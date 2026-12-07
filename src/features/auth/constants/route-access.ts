import type { Permission, Role } from "@/features/auth/types/auth.types";
import { USER_MANAGEMENT_ROUTE_ACCESS } from "@/features/auth/constants/user-management-access";

export const PUBLIC_ROUTES = ["/login"] as const;

export type PublicRoute = (typeof PUBLIC_ROUTES)[number];

export interface RouteAccessRule {
  path: string;
  label: string;
  roles?: Role[];
  permissions?: Permission[];
  permissionsMode?: "any" | "all";
}

/**
 * Permission and role requirements for protected routes.
 * Routes not listed only require authentication.
 */
export const ROUTE_ACCESS_RULES: RouteAccessRule[] = [
  {
    path: "/system",
    label: "System",
    permissions: ["view_system_status"],
  },
  {
    path: "/system/roles",
    label: "Roles",
    permissions: ["manage_roles"],
  },
  {
    path: "/system/audit",
    label: "Audit Log",
    permissions: ["view_audit_log"],
  },
  {
    path: "/dashboard",
    label: "Dashboard",
    permissions: ["access_dashboard"],
  },
  {
    path: "/statistics",
    label: "Statistics",
    permissions: ["view_statistics"],
  },
  {
    path: "/analytics",
    label: "Analytics",
    permissions: ["view_analytics"],
  },
  {
    path: "/calendar",
    label: "Calendar",
    permissions: ["view_calendar"],
  },
  {
    path: "/xray",
    label: "X-Ray",
    permissions: ["use_xray"],
  },
  {
    path: "/data-center",
    label: "Data Center",
    permissions: ["manage_integrations"],
  },
  {
    path: "/integrations",
    label: "Integrations",
    permissions: ["manage_integrations"],
  },
  {
    path: "/integrations/*",
    label: "Integration Detail",
    permissions: ["manage_integrations"],
  },
  {
    path: "/positions",
    label: "Positions",
    permissions: ["view_positions", "create_positions"],
    permissionsMode: "any",
  },
  {
    path: "/positions/*",
    label: "Position Detail",
    permissions: ["view_positions", "create_positions"],
    permissionsMode: "any",
  },
  {
    path: "/settings",
    label: "Settings",
    permissions: ["access_settings"],
  },
  {
    path: "/settings/candidate-fields",
    label: "Candidate Fields",
    permissions: ["manage_system_settings"],
  },
  {
    path: "/settings/bridge-keys",
    label: "Bridge API Keys",
    permissions: ["manage_integrations", "use_bridge"],
    permissionsMode: "any",
  },
  {
    path: "/settings/calendar",
    label: "Calendar Connections",
    permissions: ["view_calendar"],
  },
  {
    path: "/users",
    label: USER_MANAGEMENT_ROUTE_ACCESS.label,
    permissions: USER_MANAGEMENT_ROUTE_ACCESS.permissions,
  },
  {
    path: "/users/*",
    label: "User Details",
    permissions: USER_MANAGEMENT_ROUTE_ACCESS.permissions,
  },
  {
    path: "/recruiters/*",
    label: "Recruiter",
    permissions: ["manage_users"],
  },
  {
    path: "/departments/*",
    label: "Department",
    permissions: ["manage_system_settings"],
  },
  {
    path: "/applications",
    label: "Applications",
    permissions: ["access_applications"],
  },
  {
    path: "/applications/*",
    label: "Application Detail",
    permissions: ["access_applications"],
  },
  {
    path: "/candidates",
    label: "Candidates",
    permissions: ["view_candidates"],
  },
  {
    path: "/candidates/*",
    label: "Candidate Profile",
    permissions: ["view_candidates"],
  },
  {
    path: "/pipeline",
    label: "Pipeline",
    permissions: ["access_pipeline"],
  },
  {
    path: "/tasks",
    label: "Tasks",
    permissions: ["access_tasks"],
  },
  {
    path: "/activity",
    label: "Activity",
    permissions: ["access_activity"],
  },
];

export const PROTECTED_ROUTE_PREFIXES = [
  "/dashboard",
  "/system",
  "/candidates",
  "/applications",
  "/pipeline",
  "/tasks",
  "/statistics",
  "/analytics",
  "/calendar",
  "/xray",
  "/settings",
  "/positions",
  "/integrations",
  "/data-center",
  "/users",
  "/profile",
  "/notifications",
  "/activity",
  "/recruiters",
  "/departments",
] as const;
