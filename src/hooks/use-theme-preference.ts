"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { useAuth } from "@/features/auth/context/authentication-context";
import { useProfileStore } from "@/features/profile/stores/profile.store";
import { STORAGE_KEYS } from "@/lib/storage/storage-keys";
import { useThemeStore, type ThemePreference } from "@/stores/theme.store";

export const THEME_COOKIE_NAME = "december-one-theme";
const THEME_COOKIE_MAX_AGE = 60 * 60 * 24 * 365;

export { type ThemePreference };

function normalizedTheme(value: string | undefined | null): ThemePreference {
  return value === "light" || value === "system" ? value : "dark";
}

function browserPrefersLight(): boolean {
  return (
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-color-scheme: light)").matches
  );
}

function resolvedIsLight(preference: ThemePreference): boolean {
  if (preference === "light") return true;
  if (preference === "system") return browserPrefersLight();
  return false;
}

function readInitialPreference(): ThemePreference {
  if (typeof window === "undefined") return "dark";

  const cookieValue = document.cookie
    .split("; ")
    .find((entry) => entry.startsWith(`${THEME_COOKIE_NAME}=`))
    ?.split("=")[1];

  return normalizedTheme(
    window.localStorage.getItem(STORAGE_KEYS.THEME) ?? cookieValue ?? "dark"
  );
}

/**
 * Single source of truth for the visual theme. Browser storage is authoritative,
 * the shared store synchronizes every consumer on the page, the profile record
 * mirrors the choice for settings, and the cookie lets SSR render the first frame.
 */
export function useThemePreference() {
  const { user } = useAuth();
  const getProfile = useProfileStore((state) => state.getProfile);
  const updateProfile = useProfileStore((state) => state.updateProfile);
  const preference = useThemeStore((state) => state.preference);
  const setStorePreference = useThemeStore((state) => state.setPreference);
  const hydrated = useRef(false);
  const [systemPrefersLight, setSystemPrefersLight] = useState(false);

  const applyVisual = useCallback((next: ThemePreference) => {
    const isLight = resolvedIsLight(next);
    const root = document.documentElement;

    root.classList.toggle("light", isLight);
    root.classList.toggle("dark", !isLight);
    root.style.colorScheme = isLight ? "light" : "dark";
  }, []);

  const applyPreference = useCallback(
    (next: ThemePreference, persist = true) => {
      applyVisual(next);
      if (persist) {
        window.localStorage.setItem(STORAGE_KEYS.THEME, next);
      }
      document.cookie = `${THEME_COOKIE_NAME}=${next}; path=/; max-age=${THEME_COOKIE_MAX_AGE}; SameSite=Lax`;
      setStorePreference(next);
    },
    [applyVisual, setStorePreference]
  );

  const setPreference = useCallback(
    (next: ThemePreference) => {
      applyPreference(next);
      if (user) {
        const profile = getProfile(user.id);
        updateProfile(user.id, {
          preferences: { ...profile.preferences, theme: next },
        });
      }
    },
    [applyPreference, getProfile, updateProfile, user]
  );

  const toggleTheme = useCallback(() => {
    const isLight = resolvedIsLight(preference);
    setPreference(isLight ? "dark" : "light");
  }, [preference, setPreference]);

  // Hydrate the shared store from the persisted value once, without writing
  // localStorage again.
  useEffect(() => {
    if (hydrated.current) return;
    hydrated.current = true;
    applyPreference(readInitialPreference(), false);
  }, [applyPreference]);

  // Browser storage is authoritative; keep the signed-in user's profile copy
  // aligned so settings always reflects the theme currently on screen.
  useEffect(() => {
    if (!user || !hydrated.current) return;

    const profile = getProfile(user.id);
    if (profile.preferences.theme !== preference) {
      updateProfile(user.id, {
        preferences: { ...profile.preferences, theme: preference },
      });
    }
  }, [getProfile, preference, updateProfile, user]);

  useEffect(() => {
    const query = window.matchMedia("(prefers-color-scheme: light)");
    const update = () => setSystemPrefersLight(query.matches);

    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  // Only the visual classes change when the OS preference changes; the stored
  // "system" choice stays untouched.
  useEffect(() => {
    applyVisual(preference);
  }, [applyVisual, preference, systemPrefersLight]);

  // Keep every open tab on the same preference. A stale tab must not write its
  // old value back after another tab toggles the theme.
  useEffect(() => {
    const syncFromStorage = (event: StorageEvent) => {
      if (event.key !== STORAGE_KEYS.THEME || !event.newValue) return;
      applyPreference(normalizedTheme(event.newValue), false);
    };

    window.addEventListener("storage", syncFromStorage);
    return () => window.removeEventListener("storage", syncFromStorage);
  }, [applyPreference]);

  const isLight = useMemo(
    () => preference === "light" || (preference === "system" && systemPrefersLight),
    [preference, systemPrefersLight]
  );

  return { preference, isLight, setPreference, toggleTheme };
}
