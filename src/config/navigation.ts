import {
  ActivityIcon,
  BarChart3Icon,
  BriefcaseIcon,
  CalendarDaysIcon,
  DatabaseIcon,
  FileTextIcon,
  HistoryIcon,
  KanbanIcon,
  KeyRoundIcon,
  LayoutDashboardIcon,
  ListTodoIcon,
  SettingsIcon,
  SearchIcon,
  ShieldIcon,
  UserCogIcon,
  UsersIcon,
  type LucideIcon,
} from "lucide-react";

import type { Permission, Role } from "@/features/auth/types/auth.types";
import { ROUTES } from "@/lib/constants/routes";

export type NavTitleKey =
  | "dashboard"
  | "system"
  | "roles"
  | "audit"
  | "candidates"
  | "pipeline"
  | "positions"
  | "tasks"
  | "statistics"
  | "analytics"
  | "calendar"
  | "xray"
  | "dataCenter"
  | "applications"
  | "users"
  | "settings"
  | "notifications"
  | "activity"
  | "myProfile"
  | "profile"
  | "departments";

export type PageTitleKey = NavTitleKey;

export interface NavItem {
  titleKey: NavTitleKey;
  href: string;
  icon: LucideIcon;
  /** Legacy role hint for built-in roles. Dynamic roles rely on `permission`. */
  roles?: Role[];
  permission?: Permission;
}

export const NAV_ITEMS: NavItem[] = [
  {
    titleKey: "system",
    href: ROUTES.SYSTEM,
    icon: ShieldIcon,
    roles: ["super_admin"],
    permission: "view_system_status",
  },
  {
    titleKey: "dashboard",
    href: ROUTES.DASHBOARD,
    icon: LayoutDashboardIcon,
    roles: ["super_admin", "admin", "team_lead", "recruiter", "hiring_manager"],
    permission: "access_dashboard",
  },
  {
    titleKey: "candidates",
    href: ROUTES.CANDIDATES,
    icon: UsersIcon,
    roles: ["admin", "team_lead", "recruiter", "hiring_manager"],
    permission: "view_candidates",
  },
  {
    titleKey: "applications",
    href: ROUTES.APPLICATIONS,
    icon: FileTextIcon,
    roles: ["admin", "team_lead", "recruiter", "hiring_manager"],
    permission: "access_applications",
  },
  {
    titleKey: "pipeline",
    href: ROUTES.PIPELINE,
    icon: KanbanIcon,
    roles: ["admin", "team_lead", "recruiter"],
    permission: "access_pipeline",
  },
  {
    titleKey: "positions",
    href: ROUTES.POSITIONS,
    icon: BriefcaseIcon,
    roles: ["admin", "hiring_manager"],
    permission: "view_positions",
  },
  {
    titleKey: "tasks",
    href: ROUTES.TASKS,
    icon: ListTodoIcon,
    roles: ["admin", "team_lead", "recruiter"],
    permission: "access_tasks",
  },
  {
    titleKey: "activity",
    href: ROUTES.ACTIVITY,
    icon: ActivityIcon,
    roles: ["admin", "team_lead", "recruiter"],
    permission: "access_activity",
  },
  {
    titleKey: "statistics",
    href: ROUTES.STATISTICS,
    icon: BarChart3Icon,
    roles: ["admin", "team_lead"],
    permission: "view_statistics",
  },
  {
    titleKey: "analytics",
    href: ROUTES.ANALYTICS,
    icon: BarChart3Icon,
    roles: ["admin", "team_lead", "recruiter", "super_admin"],
    permission: "view_analytics",
  },
  {
    titleKey: "calendar",
    href: ROUTES.CALENDAR,
    icon: CalendarDaysIcon,
    roles: ["admin", "team_lead", "recruiter", "hiring_manager"],
    permission: "view_calendar",
  },
  {
    titleKey: "xray",
    href: ROUTES.XRAY,
    icon: SearchIcon,
    roles: ["admin", "team_lead", "recruiter", "super_admin"],
    permission: "use_xray",
  },
  {
    titleKey: "roles",
    href: ROUTES.SYSTEM_ROLES,
    icon: KeyRoundIcon,
    roles: ["super_admin"],
    permission: "manage_roles",
  },
  {
    titleKey: "audit",
    href: ROUTES.SYSTEM_AUDIT,
    icon: HistoryIcon,
    roles: ["super_admin"],
    permission: "view_audit_log",
  },
  {
    titleKey: "dataCenter",
    href: ROUTES.DATA_CENTER,
    icon: DatabaseIcon,
    roles: ["admin", "super_admin"],
    permission: "manage_integrations",
  },
  {
    titleKey: "users",
    href: ROUTES.USERS,
    icon: UserCogIcon,
    roles: ["admin", "super_admin"],
    permission: "manage_users",
  },
  {
    titleKey: "settings",
    href: ROUTES.SETTINGS,
    icon: SettingsIcon,
    roles: ["admin", "super_admin"],
    permission: "access_settings",
  },
];

export const PAGE_TITLE_KEYS: Record<string, PageTitleKey> = {
  [ROUTES.DASHBOARD]: "dashboard",
  [ROUTES.SYSTEM]: "system",
  [ROUTES.SYSTEM_ROLES]: "roles",
  [ROUTES.SYSTEM_AUDIT]: "audit",
  [ROUTES.CANDIDATES]: "candidates",
  [ROUTES.APPLICATIONS]: "applications",
  [ROUTES.PIPELINE]: "pipeline",
  [ROUTES.POSITIONS]: "positions",
  [ROUTES.TASKS]: "tasks",
  [ROUTES.ACTIVITY]: "activity",
  [ROUTES.NOTIFICATIONS]: "notifications",
  [ROUTES.STATISTICS]: "statistics",
  [ROUTES.ANALYTICS]: "analytics",
  [ROUTES.CALENDAR]: "calendar",
  [ROUTES.XRAY]: "xray",
  [ROUTES.DATA_CENTER]: "dataCenter",
  [ROUTES.USERS]: "users",
  [ROUTES.PROFILE]: "myProfile",
  [ROUTES.SETTINGS]: "settings",
  [ROUTES.SETTINGS_CANDIDATE_FIELDS]: "settings",
  [ROUTES.SETTINGS_BRIDGE_KEYS]: "settings",
  [ROUTES.SETTINGS_CALENDAR]: "settings",
  [ROUTES.INTEGRATIONS]: "settings",
  [ROUTES.DEPARTMENTS]: "departments",
};
