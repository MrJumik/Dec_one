import type { Role } from "@/features/auth/types/auth.types";
import {
  createDefaultDashboardVisibility,
  DEFAULT_DASHBOARD_WIDGET_ORDER,
  LEGACY_WIDGET_ID_MAP,
  ROLE_DASHBOARD_WIDGETS,
} from "@/features/dashboard/constants/role-dashboard-config";
import type {
  DashboardLayoutPreferences,
  DashboardWidgetId,
  UserProfileRecord,
} from "@/features/profile/types/profile.types";

function mergeWidgetOrder(
  savedOrder: DashboardWidgetId[],
  defaultOrder: DashboardWidgetId[]
): DashboardWidgetId[] {
  const roleWidgetIds = new Set(defaultOrder);
  const normalizedSaved = savedOrder.filter((id) => roleWidgetIds.has(id));
  const missing = defaultOrder.filter((id) => !normalizedSaved.includes(id));

  return [...normalizedSaved, ...missing];
}

function migrateLegacyWidgets(
  role: Role,
  legacyWidgets: Partial<Record<string, boolean>>
): Partial<Record<DashboardWidgetId, boolean>> {
  const visibility = createDefaultDashboardVisibility(role);

  for (const [legacyId, enabled] of Object.entries(legacyWidgets)) {
    const mappedId = LEGACY_WIDGET_ID_MAP[legacyId];
    if (mappedId && ROLE_DASHBOARD_WIDGETS[role].some((widget) => widget.id === mappedId)) {
      visibility[mappedId] = enabled ?? true;
    }
  }

  return visibility;
}

export function getDefaultDashboardLayout(role: Role): DashboardLayoutPreferences {
  return {
    order: [...DEFAULT_DASHBOARD_WIDGET_ORDER[role]],
    visibility: createDefaultDashboardVisibility(role),
  };
}

export function resolveDashboardLayout(
  profile: UserProfileRecord,
  role: Role
): DashboardLayoutPreferences {
  const defaults = getDefaultDashboardLayout(role);
  const saved = profile.dashboardLayout?.[role];

  if (saved) {
    return {
      order: mergeWidgetOrder(saved.order ?? defaults.order, defaults.order),
      visibility: {
        ...defaults.visibility,
        ...saved.visibility,
      },
    };
  }

  if (profile.dashboardWidgets) {
    return {
      order: defaults.order,
      visibility: {
        ...defaults.visibility,
        ...migrateLegacyWidgets(role, profile.dashboardWidgets),
      },
    };
  }

  return defaults;
}

export function getVisibleWidgetOrder(
  layout: DashboardLayoutPreferences,
  role: Role
): DashboardWidgetId[] {
  const roleWidgetIds = new Set(ROLE_DASHBOARD_WIDGETS[role].map((widget) => widget.id));

  return layout.order.filter(
    (widgetId) =>
      roleWidgetIds.has(widgetId) && (layout.visibility[widgetId] ?? true)
  ).filter((widgetId, index, array) => array.indexOf(widgetId) === index);
}

export function moveWidgetInOrder(
  order: DashboardWidgetId[],
  widgetId: DashboardWidgetId,
  direction: "up" | "down"
): DashboardWidgetId[] {
  const index = order.indexOf(widgetId);

  if (index === -1) {
    return order;
  }

  const targetIndex = direction === "up" ? index - 1 : index + 1;

  if (targetIndex < 0 || targetIndex >= order.length) {
    return order;
  }

  const nextOrder = [...order];
  [nextOrder[index], nextOrder[targetIndex]] = [nextOrder[targetIndex], nextOrder[index]];

  return nextOrder;
}

export interface DashboardWidgetRow {
  widgets: DashboardWidgetId[];
}

export function groupWidgetsIntoRows(
  widgetIds: DashboardWidgetId[],
  role: Role
): DashboardWidgetRow[] {
  const rows: DashboardWidgetRow[] = [];
  let index = 0;

  while (index < widgetIds.length) {
    const currentId = widgetIds[index];
    const currentDefinition = ROLE_DASHBOARD_WIDGETS[role].find(
      (widget) => widget.id === currentId
    );
    const nextId = widgetIds[index + 1];
    const nextDefinition = nextId
      ? ROLE_DASHBOARD_WIDGETS[role].find((widget) => widget.id === nextId)
      : undefined;

    if (
      currentDefinition?.span === "half" &&
      nextDefinition?.span === "half"
    ) {
      rows.push({ widgets: [currentId, nextId] });
      index += 2;
      continue;
    }

    rows.push({ widgets: [currentId] });
    index += 1;
  }

  return rows;
}
