import { create } from "zustand";
import { persist } from "zustand/middleware";

import {
  createDefaultProfileRecord,
  DEFAULT_PROFILE_NOTIFICATIONS,
  DEFAULT_PROFILE_PREFERENCES,
} from "@/features/profile/constants/profile.defaults";
import type {
  DashboardLayoutPreferences,
  UpdateUserProfileInput,
  UserProfileRecord,
} from "@/features/profile/types/profile.types";
import type { Role } from "@/features/auth/types/auth.types";
import { localPreferencesApi } from "@/features/candidates/services/local-preferences-api.service";
import { isLocalSqliteDriver } from "@/lib/local-db/driver";
import { STORAGE_KEYS } from "@/lib/storage/storage-keys";
import { clientPersistStorage } from "@/lib/storage/client-persist-storage";

interface ProfileStore {
  profiles: Record<string, UserProfileRecord>;
  getProfile: (userId: string) => UserProfileRecord;
  updateProfile: (userId: string, input: UpdateUserProfileInput) => void;
  resetProfile: (userId: string) => void;
}

function mergeDashboardLayout(
  current: Partial<Record<Role, DashboardLayoutPreferences>>,
  incoming: Partial<Record<Role, Partial<DashboardLayoutPreferences>>>
): Partial<Record<Role, DashboardLayoutPreferences>> {
  const merged = { ...current };

  for (const role of Object.keys(incoming) as Role[]) {
    const currentRoleLayout = current[role];
    const incomingRoleLayout = incoming[role];

    if (!incomingRoleLayout) {
      continue;
    }

    merged[role] = {
      order: incomingRoleLayout.order ?? currentRoleLayout?.order ?? [],
      visibility: {
        ...currentRoleLayout?.visibility,
        ...incomingRoleLayout.visibility,
      },
    };
  }

  return merged;
}

function mirrorProfile(userId: string, profile: UserProfileRecord): void {
  if (!isLocalSqliteDriver() || typeof window === "undefined") return;
  void localPreferencesApi
    .save("profile", profile)
    .catch((error) => console.error("[Profile] Failed to persist preferences:", error));
}

export const useProfileStore = create<ProfileStore>()(
  persist(
    (set, get) => ({
      profiles: {},

      getProfile: (userId) => {
        const existing = get().profiles[userId];
        if (existing) {
          return {
            ...createDefaultProfileRecord(userId),
            ...existing,
            preferences: {
              ...createDefaultProfileRecord(userId).preferences,
              ...existing.preferences,
            },
            notifications: {
              ...createDefaultProfileRecord(userId).notifications,
              ...existing.notifications,
            },
            dashboardLayout: {
              ...createDefaultProfileRecord(userId).dashboardLayout,
              ...existing.dashboardLayout,
            },
          };
        }

        const created = createDefaultProfileRecord(userId);
        set((state) => ({
          profiles: { ...state.profiles, [userId]: created },
        }));
        return created;
      },

      updateProfile: (userId, input) => {
        let nextProfile: UserProfileRecord | undefined;

        set((state) => {
          const current = state.profiles[userId] ?? createDefaultProfileRecord(userId);
          nextProfile = {
            ...current,
            avatarUrl: input.avatarUrl !== undefined ? input.avatarUrl : current.avatarUrl,
            preferences: {
              ...current.preferences,
              ...input.preferences,
            },
            notifications: {
              ...current.notifications,
              ...input.notifications,
            },
            dashboardLayout: input.dashboardLayout
              ? mergeDashboardLayout(current.dashboardLayout, input.dashboardLayout)
              : current.dashboardLayout,
          };

          return {
            profiles: {
              ...state.profiles,
              [userId]: nextProfile,
            },
          };
        });

        if (nextProfile) mirrorProfile(userId, nextProfile);
      },

      resetProfile: (userId) => {
        const nextProfile = createDefaultProfileRecord(userId);
        set((state) => ({
          profiles: {
            ...state.profiles,
            [userId]: nextProfile,
          },
        }));
        mirrorProfile(userId, nextProfile);
      },
    }),
    {
      name: STORAGE_KEYS.PROFILES,
      storage: clientPersistStorage,
      skipHydration: true,
      partialize: (state) => ({ profiles: state.profiles }),
    }
  )
);

export { DEFAULT_PROFILE_NOTIFICATIONS, DEFAULT_PROFILE_PREFERENCES };
