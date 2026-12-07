import type { Role } from "@/features/auth/types/auth.types";
import {
  ROLE_DASHBOARD_WIDGETS,
  createDefaultDashboardVisibility,
  DEFAULT_DASHBOARD_WIDGET_ORDER,
} from "@/features/dashboard/constants/role-dashboard-config";
import type { DashboardWidgetId } from "@/features/profile/types/profile.types";

export function getDashboardWidgetOptionsForRole(role: Role) {
  return ROLE_DASHBOARD_WIDGETS[role].map((widget) => ({
    id: widget.id,
    messageKey: widget.messageKey,
  }));
}

export {
  createDefaultDashboardVisibility as DEFAULT_DASHBOARD_WIDGETS,
  DEFAULT_DASHBOARD_WIDGET_ORDER,
};

export type { DashboardWidgetId };
