import { useMemo } from "react";

import { useAuth } from "@/features/auth/context/authentication-context";
import { usePermissions } from "@/features/auth/context/permission-context";
import { useRole } from "@/features/auth/context/role-context";
import type { Role } from "@/features/auth/types/auth.types";

export interface TaskPermissions {
  role: Role | null;
  userName: string;
  canCreateTasks: boolean;
  canAssignTasks: boolean;
  canEditAll: boolean;
  isRecruiter: boolean;
}

export function useTaskPermissions(): TaskPermissions {
  const { user } = useAuth();
  const { role } = useRole();
  const { hasPermission } = usePermissions();

  return useMemo(() => {
    const canAccessTasks = hasPermission("access_tasks");
    const canManageTasks = canAccessTasks && hasPermission("assign_tasks");

    return {
      role,
      userName: user?.fullName ?? "",
      canCreateTasks: canManageTasks,
      canAssignTasks: canManageTasks,
      canEditAll: canManageTasks,
      isRecruiter: !canManageTasks,
    };
  }, [hasPermission, role, user?.fullName]);
}
