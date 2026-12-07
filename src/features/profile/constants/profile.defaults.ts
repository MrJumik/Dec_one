import type {
  ProfileNotifications,
  ProfilePreferences,
  UserProfileRecord,
} from "@/features/profile/types/profile.types";

export const DEFAULT_PROFILE_PREFERENCES: ProfilePreferences = {
  language: "uk",
  theme: "dark",
  timezone: "Europe/Kyiv",
  dateFormat: "dmy",
};

export const DEFAULT_PROFILE_NOTIFICATIONS: ProfileNotifications = {
  emailNotifications: true,
  browserNotifications: true,
  taskReminders: true,
  candidateUpdates: true,
};

export function createDefaultProfileRecord(userId: string): UserProfileRecord {
  return {
    userId,
    avatarUrl: null,
    preferences: { ...DEFAULT_PROFILE_PREFERENCES },
    notifications: { ...DEFAULT_PROFILE_NOTIFICATIONS },
    dashboardLayout: {},
  };
}
