import {
  USER_MANAGEMENT_PERMISSION,
  USER_MANAGEMENT_ROLES,
} from "@/features/auth/constants/user-management-access";
import type { Role } from "@/features/auth/types/auth.types";
import { hasPermission } from "@/features/auth/utils/permission-helpers";

function canAccessUserManagement(role: Role | null): boolean {
  if (!role || !USER_MANAGEMENT_ROLES.includes(role)) {
    return false;
  }

  return hasPermission(role, USER_MANAGEMENT_PERMISSION);
}

export { canAccessUserManagement };
