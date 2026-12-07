"use client";

import type { AccessRole } from "@/features/auth/types/auth.types";
import { normalizeRole } from "@/lib/access-control/defaults";
import { useAccessControlStore } from "@/lib/access-control/store";
import { usePresentationDataStore } from "@/lib/demo/stores/presentation-data.store";
import { isLocalSqliteDriver } from "@/lib/local-db/driver";
import type { LocalEntityKind } from "@/lib/local-db/entity-kinds";
import { readStorageItem, writeStorageItem } from "@/lib/storage/local-storage";
import { STORAGE_KEYS } from "@/lib/storage/storage-keys";
import type { CandidateFieldDefinition, CandidateFieldRule } from "@/features/candidate-fields/types/candidate-fields.types";
import { useCandidateFieldsStore } from "@/features/candidate-fields/stores/candidate-fields.store";
import { localEntityApi } from "@/features/candidates/services/local-entity-api.service";
import { localPreferencesApi } from "@/features/candidates/services/local-preferences-api.service";
import type { Application } from "@/features/applications/types/application.types";
import type { Position } from "@/features/positions/types/position.types";
import { usePositionsStore } from "@/features/positions/stores/positions.store";
import { useSettingsStore } from "@/features/settings/stores/settings.store";
import { createDefaultProfileRecord } from "@/features/profile/constants/profile.defaults";
import type { UserProfileRecord } from "@/features/profile/types/profile.types";
import { useProfileStore } from "@/features/profile/stores/profile.store";
import type { ManagedUser } from "@/features/users/types/user.types";
import { useUsersStore } from "@/features/users/stores/users.store";

interface ImportMarker {
  importedAt: string;
  kinds: string[];
}

interface PersistShape<T> {
  state?: T;
}

let syncStarted = false;
let hydrating = false;
let unsubscribers: Array<() => void> = [];
const saveTimers = new Map<LocalEntityKind, number>();

function readBrowserState<T>(key: string): T | null {
  return readStorageItem<PersistShape<T> | null>(key, null)?.state ?? null;
}

function mergeById<T extends { id: string }>(current: T[], incoming: T[]): T[] {
  const byId = new Map(current.map((item) => [item.id, item]));
  for (const item of incoming) byId.set(item.id, item);
  return [...byId.values()];
}

async function importKind<T>(
  kind: LocalEntityKind,
  browserItems: readonly T[] | undefined
): Promise<boolean> {
  if (!browserItems || browserItems.length === 0) return false;

  try {
    const existing = await localEntityApi.list<unknown>(kind);
    if (existing.length > 0) return false;
    await localEntityApi.save(kind, browserItems, { import: true });
    return true;
  } catch (error) {
    console.warn(`[Local SQLite] Skipped ${kind} import:`, error);
    return false;
  }
}

/**
 * One-time bridge for entities that used to live only in browser storage.
 * Server records always win, and nothing is deleted from either side.
 */
export async function importBrowserEntitiesIntoSqlite(): Promise<void> {
  if (!isLocalSqliteDriver() || typeof window === "undefined") return;
  if (readStorageItem<ImportMarker | null>(STORAGE_KEYS.LOCAL_ENTITIES_IMPORT, null)) return;

  const users = readBrowserState<{ users?: Array<{ id: string }> }>(STORAGE_KEYS.USERS)?.users;
  const positions = readBrowserState<{ positions?: Array<{ id: string }> }>(STORAGE_KEYS.POSITIONS)?.positions;
  const applications = readBrowserState<{ applications?: Array<{ id: string }> }>(
    STORAGE_KEYS.PRESENTATION_DATA
  )?.applications;
  const fields = readBrowserState<{ fields?: Array<{ id: string }> }>(
    STORAGE_KEYS.CANDIDATE_FIELDS
  )?.fields;
  const rules = readBrowserState<{ rules?: Array<{ id: string }> }>(
    STORAGE_KEYS.CANDIDATE_FIELDS
  )?.rules;
  const roles = readBrowserState<{ roles?: Array<{ id: string }> }>(STORAGE_KEYS.ACCESS_CONTROL)?.roles;
  const settings = readBrowserState<{ settings?: Record<string, unknown> }>(STORAGE_KEYS.SETTINGS)?.settings;

  const imported: string[] = [];
  if (await importKind("users", users)) imported.push("users");
  if (await importKind("positions", positions)) imported.push("positions");
  if (await importKind("applications", applications)) imported.push("applications");
  if (await importKind("candidateFields", fields)) imported.push("candidateFields");
  if (await importKind("fieldRules", rules)) imported.push("fieldRules");
  if (await importKind("roles", roles)) imported.push("roles");
  if (settings && await importKind("settings", [settings])) imported.push("settings");

  writeStorageItem<ImportMarker>(STORAGE_KEYS.LOCAL_ENTITIES_IMPORT, {
    importedAt: new Date().toISOString(),
    kinds: imported,
  });
}

async function loadKind<T extends { id: string }>(
  kind: LocalEntityKind,
  apply: (items: T[]) => void
): Promise<void> {
  try {
    const items = await localEntityApi.list<T>(kind);
    if (items.length > 0) apply(items);
  } catch (error) {
    console.warn(`[Local SQLite] Could not load ${kind}:`, error);
  }
}

/** Server records are authoritative; browser defaults only fill empty stores. */
export async function loadServerEntitiesIntoStores(): Promise<void> {
  if (!isLocalSqliteDriver() || typeof window === "undefined") return;

  hydrating = true;
  try {
    await Promise.all([
      loadKind<ManagedUser>("users", (items) =>
        useUsersStore.setState((state) => ({ users: mergeById(state.users, items) }))
      ),
      loadKind<Position>("positions", (items) =>
        usePositionsStore.setState((state) => ({ positions: mergeById(state.positions, items) }))
      ),
      loadKind<Application>("applications", (items) =>
        usePresentationDataStore.setState((state) => ({
          applications: mergeById(state.applications, items),
        }))
      ),
      loadKind<CandidateFieldDefinition>("candidateFields", (items) =>
        useCandidateFieldsStore.setState((state) => ({
          fields: mergeById(state.fields, items),
        }))
      ),
      loadKind<CandidateFieldRule>("fieldRules", (items) =>
        useCandidateFieldsStore.setState((state) => ({
          rules: mergeById(state.rules, items),
        }))
      ),
      loadKind<AccessRole>("roles", (items) =>
        useAccessControlStore.setState((state) => ({
          roles: mergeById(
            state.roles,
            items.map((role) => normalizeRole(role))
          ),
        }))
      ),
    ]);

    try {
      const settings = await localEntityApi.list<Record<string, unknown>>("settings");
      if (settings[0]) useSettingsStore.setState({ settings: settings[0] as never });
    } catch (error) {
      console.warn("[Local SQLite] Could not load settings:", error);
    }
  } finally {
    hydrating = false;
  }
}

/** Mirrors the current user's profile preferences from SQLite into Zustand. */
export async function loadServerProfile(userId: string): Promise<void> {
  if (!isLocalSqliteDriver() || typeof window === "undefined") return;

  hydrating = true;
  try {
    const profile = await localPreferencesApi.get<UserProfileRecord>("profile");
    if (!profile) return;

    const defaults = createDefaultProfileRecord(userId);
    useProfileStore.setState((state) => ({
      profiles: {
        ...state.profiles,
        [userId]: {
          ...defaults,
          ...profile,
          preferences: { ...defaults.preferences, ...profile.preferences },
          notifications: { ...defaults.notifications, ...profile.notifications },
          dashboardLayout: { ...defaults.dashboardLayout, ...profile.dashboardLayout },
        },
      },
    }));
  } catch (error) {
    console.warn("[Local SQLite] Could not load profile preferences:", error);
  } finally {
    hydrating = false;
  }
}

function scheduleSave(kind: LocalEntityKind, getItems: () => unknown[]): void {
  if (!syncStarted || hydrating) return;
  const existing = saveTimers.get(kind);
  if (existing !== undefined) window.clearTimeout(existing);
  const timer = window.setTimeout(() => {
    saveTimers.delete(kind);
    void localEntityApi
      .save(kind, getItems())
      .catch((error) => console.error(`[Local SQLite] ${kind} save failed:`, error));
  }, 250);
  saveTimers.set(kind, timer);
}

/** Mirrors every store mutation into SQLite without changing the UI data flow. */
export function startLocalEntitySync(): void {
  if (!isLocalSqliteDriver() || typeof window === "undefined" || syncStarted) return;
  syncStarted = true;

  unsubscribers = [
    useUsersStore.subscribe((state) => scheduleSave("users", () => state.users)),
    usePositionsStore.subscribe((state) => scheduleSave("positions", () => state.positions)),
    usePresentationDataStore.subscribe((state) =>
      scheduleSave("applications", () => state.applications)
    ),
    useCandidateFieldsStore.subscribe((state) => {
      scheduleSave("candidateFields", () => state.fields);
      scheduleSave("fieldRules", () => state.rules);
    }),
    useAccessControlStore.subscribe((state) => scheduleSave("roles", () => state.roles)),
    useSettingsStore.subscribe((state) => scheduleSave("settings", () => [state.settings])),
  ];
}

/** Stops browser→SQLite mirroring when the session ends or the driver changes. */
export function stopLocalEntitySync(): void {
  if (!syncStarted) {
    if (typeof window !== "undefined") {
      for (const timer of saveTimers.values()) window.clearTimeout(timer);
      saveTimers.clear();
    }
    return;
  }

  for (const unsubscribe of unsubscribers) unsubscribe();
  unsubscribers = [];
  syncStarted = false;

  if (typeof window !== "undefined") {
    for (const timer of saveTimers.values()) window.clearTimeout(timer);
    saveTimers.clear();
  }
}
