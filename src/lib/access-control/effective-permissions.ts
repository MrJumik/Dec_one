import { getDefaultPermissionsForRole } from "@/features/auth/constants/roles-permissions";
import {
  DATA_SCOPE_MODULES,
  PERMISSION_IDS,
  isProtectedRole,
  type DataScopeModule,
  type Permission,
  type PermissionModule,
} from "@/features/auth/types/auth.types";

import { getModulePermissions } from "@/lib/access-control/modules";
import type { AccessResolutionInput, EffectiveAccess, ResolvedScope } from "@/lib/access-control/types";

/**
 * Single source of truth for access resolution.
 *
 * Precedence:
 * 1. system restrictions (inactive user/role) -> empty access
 * 2. personal deny
 * 3. personal allow
 * 4. role grant
 * 5. deny by default
 */
export function resolveEffectiveAccess(input: AccessResolutionInput): EffectiveAccess {
  const role = input.role ?? null;
  const roleRecord = input.roleRecord ?? null;

  if (isProtectedRole(role)) {
    const permissions = [...PERMISSION_IDS];
    const scopes = Object.fromEntries(
      DATA_SCOPE_MODULES.map((module) => [
        module,
        { mode: "all" as const },
      ])
    ) as Record<DataScopeModule, ResolvedScope>;

    return {
      role,
      roleName: roleRecord?.name ?? "Super Administrator",
      roleStatus: "active",
      permissions,
      permissionSet: new Set<Permission>(permissions),
      scopes,
    };
  }

  const systemBlocked =
    !role || input.userStatus !== "active" || roleRecord?.status === "inactive";

  const denied = new Set<Permission>(input.denyPermissions ?? []);
  const allowed = new Set<Permission>(input.allowPermissions ?? []);
  const rolePermissions = roleRecord?.permissions ?? getDefaultPermissionsForRole(role ?? "");

  const resolved = new Set<Permission>();
  if (!systemBlocked) {
    for (const permission of rolePermissions) {
      if (!denied.has(permission)) {
        resolved.add(permission);
      }
    }
    for (const permission of allowed) {
      if (!denied.has(permission)) {
        resolved.add(permission);
      }
    }
  }

  const permissions = PERMISSION_IDS.filter((permission) => resolved.has(permission));
  const scopes = {} as Record<DataScopeModule, ResolvedScope>;

  for (const moduleId of DATA_SCOPE_MODULES) {
    const mode = input.dataScopes?.[moduleId] ?? roleRecord?.dataScopes?.[moduleId] ?? "own";
    const custom = input.customScopes?.[moduleId] ?? roleRecord?.customScopes?.[moduleId];

    scopes[moduleId] = {
      mode,
      custom:
        mode === "custom"
          ? {
              userIds: custom?.userIds ?? [],
              departmentIds: custom?.departmentIds ?? [],
            }
          : undefined,
    };
  }

  return {
    role,
    roleName: roleRecord?.name ?? role ?? "",
    roleStatus: roleRecord?.status ?? "active",
    permissions,
    permissionSet: new Set<Permission>(permissions),
    scopes,
  };
}

export function hasAccessPermission(access: EffectiveAccess, permission: Permission): boolean {
  return access.permissionSet.has(permission);
}

export function hasAnyAccessPermission(
  access: EffectiveAccess,
  permissions: readonly Permission[]
): boolean {
  return permissions.some((permission) => access.permissionSet.has(permission));
}

export function hasAllAccessPermissions(
  access: EffectiveAccess,
  permissions: readonly Permission[]
): boolean {
  return permissions.every((permission) => access.permissionSet.has(permission));
}

export function canAccessModule(access: EffectiveAccess, module: PermissionModule): boolean {
  return hasAnyAccessPermission(access, getModulePermissions(module));
}
