import { getDefaultPermissionsForRole } from "@/features/auth/constants/roles-permissions";
import type { Permission, Role } from "@/features/auth/types/auth.types";

/**
 * Legacy helpers. They now fail closed for unknown/dynamic roles; UI and route
 * guards should use the effective access resolver when per-user overrides exist.
 */
function getPermissionsForRole(role: Role): Permission[] {
  return [...getDefaultPermissionsForRole(role)];
}

function hasPermission(role: Role, permission: Permission): boolean {
  return getPermissionsForRole(role).includes(permission);
}

function hasAnyPermission(role: Role, permissions: Permission[]): boolean {
  return permissions.some((permission) => hasPermission(role, permission));
}

function hasAllPermissions(role: Role, permissions: Permission[]): boolean {
  return permissions.every((permission) => hasPermission(role, permission));
}

export { getPermissionsForRole, hasAllPermissions, hasAnyPermission, hasPermission };
