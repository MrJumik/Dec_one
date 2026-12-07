import type { Role } from "@/features/auth/types/auth.types";

export type ProfileThemePreference = "light" | "dark" | "system";

export type ProfileDateFormat = "mdy" | "dmy" | "ymd";

export type DashboardWidgetId =
  | "quick-actions"
  | "todays-tasks"
  | "todays-interviews"
  | "my-pipeline"
  | "hiring-progress"
  | "new-candidates"
  | "recent-activity"
  | "team-performance"
  | "recruiter-workload"
  | "hiring-funnel"
  | "open-vacancies"
  | "tasks-attention"
  | "team-activity"
  | "system-overview"
  | "users-overview"
  | "departments-overview"
  | "vacancies-overview"
  | "candidates-overview"
  | "tasks-overview"
  | "integrations-overview"
  | "latest-activity"
  | "hot-candidates"
  | "security-check-queue"
  | "referrals-overview";

export interface ProfilePreferences {
  language: string;
  theme: ProfileThemePreference;
  timezone: string;
  dateFormat: ProfileDateFormat;
}

export interface ProfileNotifications {
  emailNotifications: boolean;
  browserNotifications: boolean;
  taskReminders: boolean;
  candidateUpdates: boolean;
}

export interface DashboardLayoutPreferences {
  order: DashboardWidgetId[];
  visibility: Partial<Record<DashboardWidgetId, boolean>>;
}

export interface UserProfileRecord {
  userId: string;
  avatarUrl: string | null;
  preferences: ProfilePreferences;
  notifications: ProfileNotifications;
  dashboardLayout: Partial<Record<Role, DashboardLayoutPreferences>>;
  /** @deprecated Migrated into dashboardLayout on read */
  dashboardWidgets?: Partial<Record<string, boolean>>;
}

export interface UpdateUserProfileInput {
  avatarUrl?: string | null;
  preferences?: Partial<ProfilePreferences>;
  notifications?: Partial<ProfileNotifications>;
  dashboardLayout?: Partial<Record<Role, Partial<DashboardLayoutPreferences>>>;
}
