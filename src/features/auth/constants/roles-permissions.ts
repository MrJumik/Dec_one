import {
  PERMISSION_IDS,
  type Permission,
  type PermissionDefinition,
  type Role,
  type RoleDefinition,
} from "@/features/auth/types/auth.types";

/**
 * Seed definitions only. Runtime roles and grants are resolved from the
 * access-control store, with these values used as the initial/default state.
 */
export const ROLES: RoleDefinition[] = [
  {
    id: "admin",
    label: "Admin",
    description: "Business administration of recruiting processes, vacancies, and team operations.",
  },
  {
    id: "super_admin",
    label: "Super Administrator",
    description: "Technical CRM configuration, users, integrations, and system health.",
  },
  {
    id: "team_lead",
    label: "Team Lead",
    description: "Team management, vacancy ownership, pipeline oversight, and team statistics.",
  },
  {
    id: "recruiter",
    label: "Recruiter",
    description: "Assigned candidates and vacancies with limited settings access.",
  },
  {
    id: "hiring_manager",
    label: "Hiring Manager",
    description: "Review assigned vacancies and candidates without recruiting administration.",
  },
];

export const PERMISSIONS: PermissionDefinition[] = [
  { id: "access_dashboard", label: "Access Dashboard", description: "Open the main dashboard.", module: "dashboard" },
  { id: "view_candidates", label: "View Candidates", description: "Browse and open candidate profiles in the pipeline.", module: "candidates" },
  { id: "create_candidates", label: "Create Candidates", description: "Add new candidate profiles.", module: "candidates" },
  { id: "edit_candidates", label: "Edit Candidates", description: "Update candidate records, notes, and recruitment data.", module: "candidates" },
  { id: "delete_candidates", label: "Delete Candidates", description: "Remove candidates from the recruitment database.", module: "candidates" },
  { id: "change_candidate_stage", label: "Change Candidate Stage", description: "Move candidates between pipeline stages.", module: "candidates" },
  { id: "assign_candidate_owner", label: "Assign Candidate Owner", description: "Reassign candidate ownership.", module: "candidates" },
  { id: "export_candidates", label: "Export Candidates", description: "Export candidate lists and reports.", module: "candidates" },
  { id: "view_candidate_pii", label: "View Candidate PII", description: "Access candidate personal data for technical diagnostics.", module: "candidates" },
  { id: "access_pipeline", label: "Access Pipeline", description: "Open the visual recruitment pipeline.", module: "pipeline" },
  { id: "manage_pipeline_stages", label: "Manage Pipeline Stages", description: "Configure pipeline stage names, order, and availability per candidate base.", module: "pipeline" },
  { id: "access_applications", label: "Access Applications", description: "Review incoming applications.", module: "applications" },
  { id: "view_positions", label: "View Positions", description: "Browse job positions relevant to the hiring process.", module: "positions" },
  { id: "create_positions", label: "Create Positions", description: "Create and manage open job positions.", module: "positions" },
  { id: "edit_positions", label: "Edit Positions", description: "Update job position details and status.", module: "positions" },
  { id: "access_tasks", label: "Access Tasks", description: "Open and manage recruitment tasks.", module: "tasks" },
  { id: "assign_tasks", label: "Assign Tasks", description: "Create and assign recruitment tasks to team members.", module: "tasks" },
  { id: "access_activity", label: "Access Activity", description: "View the workspace activity feed.", module: "activity" },
  { id: "view_statistics", label: "View Statistics", description: "Access recruitment analytics and performance reports.", module: "statistics" },
  { id: "view_analytics", label: "View Analytics", description: "Open the analytics workspace and recruitment dashboards.", module: "analytics" },
  { id: "view_recruiter_analytics", label: "View Recruiter Analytics", description: "Review recruiting performance metrics by recruiter.", module: "analytics" },
  { id: "view_department_analytics", label: "View Department Analytics", description: "Review recruiting performance metrics by department.", module: "analytics" },
  { id: "create_report_templates", label: "Create Report Templates", description: "Create reusable templates for analytics reports.", module: "analytics" },
  { id: "edit_report_templates", label: "Edit Report Templates", description: "Update existing analytics report templates.", module: "analytics" },
  { id: "delete_report_templates", label: "Delete Report Templates", description: "Remove analytics report templates.", module: "analytics" },
  { id: "create_reports", label: "Create Reports", description: "Generate reports from recruitment analytics.", module: "analytics" },
  { id: "edit_reports", label: "Edit Reports", description: "Update and rerun generated analytics reports.", module: "analytics" },
  { id: "export_reports", label: "Export Reports", description: "Export analytics reports to CSV, Excel, or PDF.", module: "analytics" },
  { id: "view_calendar", label: "View Calendar", description: "Open the recruiting calendar and your own meetings.", module: "calendar" },
  { id: "view_team_calendars", label: "View Team Calendars", description: "See meetings organized by other recruiters and team members.", module: "calendar" },
  { id: "create_meetings", label: "Schedule Meetings", description: "Create meetings for candidates and vacancies.", module: "calendar" },
  { id: "edit_meetings", label: "Edit Meetings", description: "Reschedule and update meetings you are allowed to manage.", module: "calendar" },
  { id: "cancel_meetings", label: "Cancel Meetings", description: "Cancel meetings you are allowed to manage.", module: "calendar" },
  { id: "manage_calendar_connections", label: "Manage Calendar Connections", description: "Connect and disconnect Google Calendar accounts used for scheduling.", module: "calendar" },
  { id: "manage_external_people", label: "Manage External Participants", description: "Maintain external participants who do not have an ATS account.", module: "calendar" },
  { id: "manage_users", label: "Manage Users", description: "Invite users, assign roles, and manage team access.", module: "users" },
  { id: "manage_roles", label: "Manage Roles", description: "View roles and configure module access for account types.", module: "system" },
  { id: "impersonate_users", label: "Impersonate Users", description: "Open a temporary, audited view as another user.", module: "users" },
  { id: "access_settings", label: "Access Settings", description: "Open workspace settings.", module: "settings" },
  { id: "manage_integrations", label: "Manage Integrations", description: "Configure Google, Jira, Make.com, and other integrations.", module: "integrations" },
  { id: "use_bridge", label: "Use DEC ONE Bridge", description: "Create and manage a personal API key for the DEC ONE Bridge browser extension.", module: "integrations" },
  { id: "use_xray", label: "Use X-Ray Search", description: "Run X-Ray sourcing queries and manage your own search history.", module: "xray" },
  { id: "view_system_status", label: "View System Status", description: "Inspect CRM health, availability, and technical settings.", module: "system" },
  { id: "view_system_logs", label: "View System Logs", description: "Review technical events and system errors.", module: "system" },
  { id: "manage_system_settings", label: "Manage System Settings", description: "Control system parameters and functional module availability.", module: "system" },
  { id: "view_audit_log", label: "View Audit Log", description: "Review access-control changes and administrative actions.", module: "system" },
];

export const ALL_PERMISSIONS: Permission[] = [...PERMISSION_IDS];

const ALL_BUSINESS_PERMISSIONS: Permission[] = [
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
  "view_calendar",
  "view_team_calendars",
  "create_meetings",
  "edit_meetings",
  "cancel_meetings",
  "manage_calendar_connections",
  "manage_external_people",
  "view_analytics",
  "view_recruiter_analytics",
  "view_department_analytics",
  "create_report_templates",
  "edit_report_templates",
  "delete_report_templates",
  "create_reports",
  "edit_reports",
  "export_reports",
  "manage_users",
  "manage_roles",
  "access_settings",
  "manage_integrations",
  "use_bridge",
  "use_xray",
  "view_system_status",
  "view_system_logs",
  "manage_system_settings",
  "view_audit_log",
];

const TEAM_LEAD_PERMISSIONS: Permission[] = [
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
  "access_applications",
  "view_positions",
  "create_positions",
  "edit_positions",
  "access_tasks",
  "assign_tasks",
  "access_activity",
  "view_statistics",
  "view_calendar",
  "view_team_calendars",
  "create_meetings",
  "edit_meetings",
  "cancel_meetings",
  "use_xray",
  "access_settings",
  "view_analytics",
  "view_recruiter_analytics",
  "view_department_analytics",
  "create_report_templates",
  "edit_report_templates",
  "delete_report_templates",
  "create_reports",
  "edit_reports",
  "export_reports",
];

const RECRUITER_PERMISSIONS: Permission[] = [
  "access_dashboard",
  "view_candidates",
  "create_candidates",
  "edit_candidates",
  "change_candidate_stage",
  "access_pipeline",
  "access_applications",
  "view_positions",
  "access_tasks",
  "access_activity",
  "view_analytics",
  "view_recruiter_analytics",
  "create_reports",
  "edit_reports",
  "export_reports",
  "create_report_templates",
  "edit_report_templates",
  "view_calendar",
  "create_meetings",
  "edit_meetings",
  "cancel_meetings",
  "use_xray",
  "access_settings",
];

const HIRING_MANAGER_PERMISSIONS: Permission[] = [
  "access_dashboard",
  "view_candidates",
  "access_pipeline",
  "view_positions",
  "access_activity",
  "view_calendar",
  "access_settings",
];

export const ROLE_PERMISSIONS: Record<Role, Permission[]> = {
  admin: ALL_BUSINESS_PERMISSIONS,
  super_admin: ALL_PERMISSIONS,
  team_lead: TEAM_LEAD_PERMISSIONS,
  recruiter: RECRUITER_PERMISSIONS,
  hiring_manager: HIRING_MANAGER_PERMISSIONS,
};

export const ROLE_LABELS: Record<Role, string> = Object.fromEntries(
  ROLES.map((role) => [role.id, role.label])
) as Record<Role, string>;

export function isRole(value: string): value is Role {
  return ROLES.some((role) => role.id === value);
}

export function getDefaultPermissionsForRole(role: Role): Permission[] {
  return ROLE_PERMISSIONS[role] ?? [];
}
