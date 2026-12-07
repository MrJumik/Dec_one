export const SYSTEM_ROLE_IDS = [
  "admin",
  "super_admin",
  "team_lead",
  "recruiter",
  "hiring_manager",
] as const;

export type SystemRole = (typeof SYSTEM_ROLE_IDS)[number];

/** Role identifier: system slug or a dynamically created role id. */
export type Role = string;

export const ROLE_IDS = SYSTEM_ROLE_IDS;

/** Roles whose access is granted by system logic and cannot be modified. */
export const PROTECTED_ROLE_IDS = ["super_admin"] as const;

export type ProtectedRoleId = (typeof PROTECTED_ROLE_IDS)[number];

/** Persisted values from before the role slug rename. */
export const LEGACY_ROLE_ID_MAP: Readonly<Record<string, Role>> = {
  tech_admin: "super_admin",
};

export function normalizeRoleId(value: string | null | undefined): Role | null {
  if (!value) {
    return null;
  }

  return LEGACY_ROLE_ID_MAP[value] ?? value;
}

export function isProtectedRole(role: Role | null | undefined): role is ProtectedRoleId {
  return Boolean(role && (PROTECTED_ROLE_IDS as readonly string[]).includes(role));
}

export const PERMISSION_IDS = [
  "access_dashboard",
  "view_candidates",
  "create_candidates",
  "edit_candidates",
  "delete_candidates",
  "change_candidate_stage",
  "assign_candidate_owner",
  "export_candidates",
  "view_candidate_pii",
  "access_pipeline",
  "manage_pipeline_stages",
  "access_applications",
  "view_positions",
  "create_positions",
  "edit_positions",
  "access_tasks",
  "assign_tasks",
  "access_activity",
  "view_statistics",
  "view_analytics",
  "view_recruiter_analytics",
  "view_department_analytics",
  "create_report_templates",
  "edit_report_templates",
  "delete_report_templates",
  "create_reports",
  "edit_reports",
  "export_reports",
  "view_calendar",
  "view_team_calendars",
  "create_meetings",
  "edit_meetings",
  "cancel_meetings",
  "manage_calendar_connections",
  "manage_external_people",
  "manage_users",
  "manage_roles",
  "impersonate_users",
  "access_settings",
  "manage_integrations",
  "use_bridge",
  "use_xray",
  "view_system_status",
  "view_system_logs",
  "manage_system_settings",
  "view_audit_log",
] as const;

export type Permission = (typeof PERMISSION_IDS)[number];

export const PERMISSION_MODULES = [
  "dashboard",
  "candidates",
  "applications",
  "positions",
  "tasks",
  "pipeline",
  "activity",
  "statistics",
  "analytics",
  "calendar",
  "users",
  "system",
  "settings",
  "integrations",
  "xray",
] as const;

export type PermissionModule = (typeof PERMISSION_MODULES)[number];

export const DATA_ACCESS_SCOPES = ["all", "team", "own", "related", "custom"] as const;

export type DataAccessScope = (typeof DATA_ACCESS_SCOPES)[number];

export const DATA_SCOPE_MODULES = [
  "candidates",
  "applications",
  "positions",
  "tasks",
  "analytics",
] as const;

export type DataScopeModule = (typeof DATA_SCOPE_MODULES)[number];

export type AccessRoleStatus = "active" | "inactive";

export interface CustomScopeConfig {
  userIds: string[];
  departmentIds: string[];
}

export type CustomScopeMap = Partial<Record<DataScopeModule, CustomScopeConfig>>;

export interface AccessRole {
  id: string;
  name: string;
  description: string;
  system: boolean;
  protected?: boolean;
  status: AccessRoleStatus;
  permissions: Permission[];
  /** Tracks catalog migrations so explicit revocations are never re-granted. */
  permissionVersion?: number;
  dataScopes: Partial<Record<DataScopeModule, DataAccessScope>>;
  customScopes: CustomScopeMap;
  createdAt: string;
  updatedAt: string;
}

export type PermissionDecision = "inherit" | "allow" | "deny";

export interface User {
  id: string;
  email: string;
  fullName: string;
  initials: string;
  role: Role;
  avatarColor?: string;
  avatarUrl?: string;
  allowPermissions?: Permission[];
  denyPermissions?: Permission[];
  effectivePermissions?: Permission[];
  dataScopes?: Partial<Record<DataScopeModule, DataAccessScope>>;
  customScopes?: CustomScopeMap;
  /** Explicit logical base access. Omit for unrestricted access. */
  allowedBaseIds?: string[];
}

export interface ImpersonationSessionMeta {
  sessionId: string;
  actorId: string;
  actorName: string;
  actorRole: Role;
  targetId: string;
  targetName: string;
  targetRole: Role;
  targetEmail: string;
  targetInitials: string;
  targetAvatarColor?: string;
  expiresAt: string;
  reason?: string;
}

export interface Session {
  user: User;
  accessToken: string;
  expiresAt: string;
  impersonation?: ImpersonationSessionMeta;
}

export interface AuthCredentials {
  email: string;
  password: string;
  rememberMe?: boolean;
}

export interface AuthState {
  isAuthenticated: boolean;
  isLoading: boolean;
  session: Session | null;
  user: User | null;
}

export interface PermissionDefinition {
  id: Permission;
  label: string;
  description: string;
  module: PermissionModule;
}

export interface RoleDefinition {
  id: Role;
  label: string;
  description: string;
}

export type AccessAuditAction =
  | "role_created"
  | "role_updated"
  | "role_duplicated"
  | "role_deactivated"
  | "role_activated"
  | "role_deleted"
  | "user_role_assigned"
  | "user_overrides_updated"
  | "user_scope_updated"
  | "impersonation_started"
  | "impersonation_exited"
  | "impersonation_expired"
  | "impersonation_denied";

export interface AccessAuditEvent {
  id: string;
  createdAt: string;
  actorId: string;
  actorName: string;
  action: AccessAuditAction;
  targetType: "role" | "user";
  targetId: string;
  targetName: string;
  before: Record<string, unknown> | null;
  after: Record<string, unknown> | null;
  metadata?: Record<string, unknown>;
}
