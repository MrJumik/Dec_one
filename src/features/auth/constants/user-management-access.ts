import type { Permission, Role } from "@/features/auth/types/auth.types";
import { ROUTES } from "@/lib/constants/routes";

/** Roles allowed to access User Management (/users). */
export const USER_MANAGEMENT_ROLES: Role[] = ["admin", "super_admin"];

/** Permission required to access User Management. */
export const USER_MANAGEMENT_PERMISSION: Permission = "manage_users";

export const USER_MANAGEMENT_ROUTES = [ROUTES.USERS, `${ROUTES.USERS}/`] as const;

export const USER_MANAGEMENT_ROUTE_ACCESS = {
  roles: USER_MANAGEMENT_ROLES,
  permissions: [USER_MANAGEMENT_PERMISSION] as Permission[],
  label: "Users",
};
