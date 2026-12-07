"use client";

import { useMemo } from "react";

import { ROLE_IDS } from "@/features/auth/types/auth.types";
import { useIntegrationsList } from "@/features/integrations/hooks/use-integrations";
import {
  DEMO_SYSTEM_ERRORS,
  DEMO_TECHNICAL_EVENTS,
} from "@/features/tech-admin/constants/system-events";
import { useUsersStore } from "@/features/users/stores/users.store";

function useTechAdminOverview() {
  const users = useUsersStore((state) => state.users);
  const integrations = useIntegrationsList();

  return useMemo(() => {
    const totalUsers = users.length;
    const activeUsers = users.filter((user) => user.status === "active").length;
    const roleDistribution = ROLE_IDS.map((role) => ({
      role,
      count: users.filter((user) => user.role === role).length,
    }));

    return {
      totalUsers,
      activeUsers,
      inactiveUsers: users.filter((user) => user.status === "inactive").length,
      pendingUsers: users.filter((user) => user.status === "pending").length,
      roleDistribution,
      integrations,
      errors: DEMO_SYSTEM_ERRORS,
      events: DEMO_TECHNICAL_EVENTS,
    };
  }, [integrations, users]);
}

export { useTechAdminOverview };
