import { defaultLocale, locales, type AppLocale } from "@/i18n/routing";
import { STORAGE_KEYS } from "@/lib/storage/storage-keys";

export type { AppLocale };

export const LOCALE_COOKIE_NAME = "NEXT_LOCALE";

export function isAppLocale(value: string | null | undefined): value is AppLocale {
  return value === "uk" || value === "en";
}

export function resolveLocale(candidate?: string | null): AppLocale {
  if (isAppLocale(candidate)) {
    return candidate;
  }

  return defaultLocale;
}

export function readStoredLocale(): AppLocale | null {
  if (typeof window === "undefined") {
    return null;
  }

  try {
    const stored = window.localStorage.getItem(STORAGE_KEYS.LOCALE);
    return isAppLocale(stored) ? stored : null;
  } catch {
    return null;
  }
}

export function writeStoredLocale(locale: AppLocale): void {
  if (typeof window === "undefined") {
    return;
  }

  window.localStorage.setItem(STORAGE_KEYS.LOCALE, locale);
}

export function writeLocaleCookie(locale: AppLocale): void {
  if (typeof document === "undefined") {
    return;
  }

  document.cookie = `${LOCALE_COOKIE_NAME}=${locale}; path=/; max-age=31536000; SameSite=Lax`;
}

export function persistLocale(locale: AppLocale): void {
  writeStoredLocale(locale);
  writeLocaleCookie(locale);
}

export { locales, defaultLocale };
