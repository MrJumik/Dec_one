import type { Role } from "@/features/auth/types/auth.types";
import type { DashboardWidgetId } from "@/features/profile/types/profile.types";

export type DashboardWidgetSpan = "full" | "half";

export interface RoleDashboardWidgetDefinition {
  id: DashboardWidgetId;
  span: DashboardWidgetSpan;
  messageKey: string;
}

export const ROLE_DASHBOARD_WIDGETS: Record<Role, RoleDashboardWidgetDefinition[]> = {
  recruiter: [
    { id: "quick-actions", span: "full", messageKey: "quickActions" },
    { id: "todays-tasks", span: "full", messageKey: "todaysTasks" },
    { id: "todays-interviews", span: "half", messageKey: "todaysInterviews" },
    { id: "my-pipeline", span: "half", messageKey: "myPipeline" },
    { id: "hiring-progress", span: "full", messageKey: "hiringProgress" },
    { id: "new-candidates", span: "half", messageKey: "newCandidates" },
    { id: "hot-candidates", span: "half", messageKey: "hotCandidates" },
    { id: "security-check-queue", span: "full", messageKey: "securityCheckQueue" },
    { id: "recent-activity", span: "full", messageKey: "recentActivity" },
  ],
  team_lead: [
    { id: "team-performance", span: "full", messageKey: "teamPerformance" },
    { id: "recruiter-workload", span: "half", messageKey: "recruiterWorkload" },
    { id: "hiring-funnel", span: "half", messageKey: "hiringFunnel" },
    { id: "open-vacancies", span: "full", messageKey: "openVacancies" },
    { id: "tasks-attention", span: "half", messageKey: "tasksAttention" },
    { id: "hot-candidates", span: "half", messageKey: "hotCandidates" },
    { id: "new-candidates", span: "half", messageKey: "newCandidates" },
    { id: "security-check-queue", span: "half", messageKey: "securityCheckQueue" },
    { id: "team-activity", span: "full", messageKey: "teamActivity" },
  ],
  admin: [
    { id: "system-overview", span: "full", messageKey: "systemOverview" },
    { id: "integrations-overview", span: "half", messageKey: "integrationsOverview" },
    { id: "hot-candidates", span: "half", messageKey: "hotCandidates" },
    { id: "new-candidates", span: "half", messageKey: "newCandidates" },
    { id: "security-check-queue", span: "full", messageKey: "securityCheckQueue" },
    { id: "latest-activity", span: "full", messageKey: "latestActivity" },
  ],
  super_admin: [
    { id: "system-overview", span: "full", messageKey: "systemOverview" },
    { id: "integrations-overview", span: "full", messageKey: "integrationsOverview" },
  ],
  hiring_manager: [
    { id: "open-vacancies", span: "full", messageKey: "openVacancies" },
    { id: "new-candidates", span: "half", messageKey: "newCandidates" },
    { id: "todays-interviews", span: "half", messageKey: "todaysInterviews" },
    { id: "recent-activity", span: "full", messageKey: "recentActivity" },
  ],
};

export const DEFAULT_DASHBOARD_WIDGET_ORDER: Record<Role, DashboardWidgetId[]> = {
  recruiter: ROLE_DASHBOARD_WIDGETS.recruiter.map((widget) => widget.id),
  team_lead: ROLE_DASHBOARD_WIDGETS.team_lead.map((widget) => widget.id),
  admin: ROLE_DASHBOARD_WIDGETS.admin.map((widget) => widget.id),
  super_admin: ROLE_DASHBOARD_WIDGETS.super_admin.map((widget) => widget.id),
  hiring_manager: ROLE_DASHBOARD_WIDGETS.hiring_manager.map((widget) => widget.id),
};

export function createDefaultDashboardVisibility(
  role: Role
): Record<DashboardWidgetId, boolean> {
  const visibility = {} as Record<DashboardWidgetId, boolean>;

  for (const widget of ROLE_DASHBOARD_WIDGETS[role]) {
    visibility[widget.id] = true;
  }

  return visibility;
}

export function getWidgetDefinition(
  role: Role,
  widgetId: DashboardWidgetId
): RoleDashboardWidgetDefinition | undefined {
  return ROLE_DASHBOARD_WIDGETS[role].find((widget) => widget.id === widgetId);
}

export function getWidgetSpan(role: Role, widgetId: DashboardWidgetId): DashboardWidgetSpan {
  return getWidgetDefinition(role, widgetId)?.span ?? "full";
}

/** Maps legacy widget IDs to new dashboard widget IDs. */
export const LEGACY_WIDGET_ID_MAP: Partial<Record<string, DashboardWidgetId>> = {
  "todays-tasks": "todays-tasks",
  stats: "system-overview",
  "need-attention": "tasks-attention",
  "upcoming-interviews": "todays-interviews",
  "recruitment-funnel": "hiring-funnel",
  "recent-candidates": "new-candidates",
  "recent-activity": "recent-activity",
  "referrals-overview": "new-candidates",
};
