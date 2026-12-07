"use client";

import { useMemo } from "react";

import { useRole } from "@/features/auth/context/role-context";
import { useAuth } from "@/features/auth/context/authentication-context";
import {
  getDashboardLayoutKey,
  useDashboardLayoutStore,
} from "@/features/dashboard/stores/dashboard-layout.store";
import { getDefaultDashboardLayout } from "@/features/dashboard/utils/dashboard-layout";
import type { DashboardWidgetId } from "@/features/profile/types/profile.types";

function useDashboardWidgets(): Partial<Record<DashboardWidgetId, boolean>> {
  const { user } = useAuth();
  const { role } = useRole();
  const layouts = useDashboardLayoutStore((state) => state.layouts);
  const layoutKey = user && role ? getDashboardLayoutKey(user.id, role) : null;

  return useMemo(() => {
    if (!role || !layoutKey) {
      return {};
    }

    return (layouts[layoutKey] ?? getDefaultDashboardLayout(role)).visibility;
  }, [layoutKey, layouts, role]);
}

export { useDashboardWidgets };
