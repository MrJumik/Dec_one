import {
  ALL_PERMISSIONS,
  ROLES,
  ROLE_PERMISSIONS,
  getDefaultPermissionsForRole,
} from "@/features/auth/constants/roles-permissions";
import {
  DATA_SCOPE_MODULES,
  isProtectedRole,
  type AccessRole,
  type DataAccessScope,
  type DataScopeModule,
  type Role,
} from "@/features/auth/types/auth.types";

const DEFAULT_SCOPES: Record<Role, Partial<Record<DataScopeModule, DataAccessScope>>> = {
  admin: {
    candidates: "all",
    applications: "all",
    positions: "all",
    tasks: "all",
    analytics: "own",
  },
  super_admin: {
    candidates: "all",
    applications: "all",
    positions: "all",
    tasks: "all",
    analytics: "own",
  },
  team_lead: {
    candidates: "team",
    applications: "team",
    positions: "team",
    tasks: "team",
    analytics: "own",
  },
  recruiter: {
    candidates: "own",
    applications: "own",
    positions: "team",
    tasks: "own",
    analytics: "own",
  },
  hiring_manager: {
    candidates: "related",
    applications: "related",
    positions: "related",
    tasks: "related",
    analytics: "own",
  },
};

const SEED_TIMESTAMP = "2026-01-01T00:00:00.000Z";

/** Add new catalog permissions only once, without undoing explicit revocations. */
export const ACCESS_ROLE_PERMISSION_VERSION = 4;

export function buildDefaultRoles(): AccessRole[] {
  return ROLES.map((role, index) => ({
    id: role.id,
    name: role.label,
    description: role.description,
    system: true,
    protected: role.id === "super_admin",
    status: "active",
    permissions: [...(ROLE_PERMISSIONS[role.id] ?? [])],
    permissionVersion: ACCESS_ROLE_PERMISSION_VERSION,
    dataScopes: { ...(DEFAULT_SCOPES[role.id] ?? {}) },
    customScopes: {},
    createdAt: SEED_TIMESTAMP,
    updatedAt: new Date(Date.parse(SEED_TIMESTAMP) + index).toISOString(),
  }));
}

export const DEFAULT_ROLES: AccessRole[] = buildDefaultRoles();

export function defaultScopeForRole(role: Role): Partial<Record<DataScopeModule, DataAccessScope>> {
  return DEFAULT_SCOPES[role] ?? {};
}

/**
 * Roles saved before a permission was added must receive the new defaults once.
 * A migrated version marker preserves later manual denials.
 */
export function migrateAccessRolePermissions(role: AccessRole): AccessRole {
  if (
    !role.system ||
    (role.permissionVersion ?? ACCESS_ROLE_PERMISSION_VERSION - 1) >=
      ACCESS_ROLE_PERMISSION_VERSION
  ) {
    return role;
  }

  const defaultRole = DEFAULT_ROLES.find((entry) => entry.id === role.id);
  const currentPermissions = role.permissions ?? [];
  const permissions = defaultRole
    ? [
        ...currentPermissions,
        ...defaultRole.permissions.filter(
          (permission) => !currentPermissions.includes(permission)
        ),
      ]
    : [...currentPermissions];

  return {
    ...role,
    permissions,
    permissionVersion: ACCESS_ROLE_PERMISSION_VERSION,
  };
}

export function normalizeRole(role: AccessRole): AccessRole {
  const migrated = migrateAccessRolePermissions(role);
  const fallback = getDefaultPermissionsForRole(migrated.id);
  const merged: AccessRole = {
    ...migrated,
    permissions: migrated.permissions?.length
      ? [...migrated.permissions]
      : [...fallback],
    dataScopes: { ...(defaultScopeForRole(migrated.id) ?? {}), ...(migrated.dataScopes ?? {}) },
    customScopes: migrated.customScopes ?? {},
  };

  if (!isProtectedRole(migrated.id)) {
    return merged;
  }

  const allScopes = Object.fromEntries(
    DATA_SCOPE_MODULES.map((module) => [module, "all" as const])
  ) as Partial<Record<DataScopeModule, DataAccessScope>>;

  return {
    ...merged,
    system: true,
    protected: true,
    status: "active",
    permissions: [...ALL_PERMISSIONS],
    dataScopes: allScopes,
    customScopes: {},
  };
}

export function scopeModuleList(): DataScopeModule[] {
  return [...DATA_SCOPE_MODULES];
}
