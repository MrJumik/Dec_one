"use client";

import { useCallback, useMemo, useState, type Dispatch, type SetStateAction } from "react";

import { useRole } from "@/features/auth/context/role-context";
import { useAuth } from "@/features/auth/context/authentication-context";
import type { Role } from "@/features/auth/types/auth.types";
import {
  getDashboardLayoutKey,
  useDashboardLayoutStore,
} from "@/features/dashboard/stores/dashboard-layout.store";
import {
  getDefaultDashboardLayout,
  getVisibleWidgetOrder,
  groupWidgetsIntoRows,
  moveWidgetInOrder,
} from "@/features/dashboard/utils/dashboard-layout";
import type { DashboardWidgetId } from "@/features/profile/types/profile.types";

interface UseDashboardLayoutResult {
  role: Role | null;
  layout: ReturnType<typeof useDashboardLayoutStore.getState>["getLayout"] extends (
    userId: string,
    role: Role
  ) => infer R
    ? R
    : never;
  visibleWidgetIds: DashboardWidgetId[];
  widgetRows: ReturnType<typeof groupWidgetsIntoRows>;
  customizeWidgetRows: ReturnType<typeof groupWidgetsIntoRows>;
  isCustomizing: boolean;
  setIsCustomizing: Dispatch<SetStateAction<boolean>>;
  toggleWidget: (widgetId: DashboardWidgetId) => void;
  moveWidget: (widgetId: DashboardWidgetId, direction: "up" | "down") => void;
  reorderWidgets: (nextOrder: DashboardWidgetId[]) => void;
  resetLayout: () => void;
  isWidgetVisible: (widgetId: DashboardWidgetId) => boolean;
}

function useDashboardLayout(): UseDashboardLayoutResult {
  const { role } = useRole();
  const { user } = useAuth();
  const layouts = useDashboardLayoutStore((state) => state.layouts);
  const setLayout = useDashboardLayoutStore((state) => state.setLayout);
  const resetLayoutInStore = useDashboardLayoutStore((state) => state.resetLayout);
  const [isCustomizing, setIsCustomizing] = useState(false);

  const layoutKey = user && role ? getDashboardLayoutKey(user.id, role) : null;

  const layout = useMemo(() => {
    if (!role || !layoutKey) {
      return getDefaultDashboardLayout(role ?? "recruiter");
    }

    return layouts[layoutKey] ?? getDefaultDashboardLayout(role);
  }, [layoutKey, layouts, role]);

  const visibleWidgetIds = useMemo(
    () => (role ? getVisibleWidgetOrder(layout, role) : []),
    [layout, role]
  );

  const widgetRows = useMemo(
    () => (role ? groupWidgetsIntoRows(visibleWidgetIds, role) : []),
    [role, visibleWidgetIds]
  );

  const customizeWidgetRows = useMemo(
    () => (role ? groupWidgetsIntoRows(layout.order, role) : []),
    [layout.order, role]
  );

  const persistLayout = useCallback(
    (nextLayout: typeof layout) => {
      if (!user || !role) {
        return;
      }

      setLayout(user.id, role, nextLayout);
    },
    [role, setLayout, user]
  );

  const toggleWidget = useCallback(
    (widgetId: DashboardWidgetId) => {
      const nextLayout = {
        ...layout,
        visibility: {
          ...layout.visibility,
          [widgetId]: !(layout.visibility[widgetId] ?? true),
        },
      };
      persistLayout(nextLayout);
    },
    [layout, persistLayout]
  );

  const moveWidget = useCallback(
    (widgetId: DashboardWidgetId, direction: "up" | "down") => {
      const nextOrder = moveWidgetInOrder(layout.order, widgetId, direction);

      if (nextOrder === layout.order) {
        return;
      }

      persistLayout({
        ...layout,
        order: nextOrder,
      });
    },
    [layout, persistLayout]
  );

  const reorderWidgets = useCallback(
    (nextOrder: DashboardWidgetId[]) => {
      persistLayout({
        ...layout,
        order: nextOrder,
      });
    },
    [layout, persistLayout]
  );

  const resetLayout = useCallback(() => {
    if (!user || !role) {
      return;
    }

    resetLayoutInStore(user.id, role);
  }, [resetLayoutInStore, role, user]);

  const isWidgetVisible = useCallback(
    (widgetId: DashboardWidgetId) => layout.visibility[widgetId] ?? true,
    [layout.visibility]
  );

  return {
    role,
    layout,
    visibleWidgetIds,
    widgetRows,
    customizeWidgetRows,
    isCustomizing,
    setIsCustomizing,
    toggleWidget,
    moveWidget,
    reorderWidgets,
    resetLayout,
    isWidgetVisible,
  };
}

export { useDashboardLayout };
