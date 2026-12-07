import { describe, expect, it } from "vitest";

import {
  ACCESS_ROLE_PERMISSION_VERSION,
  DEFAULT_ROLES,
  migrateAccessRolePermissions,
} from "@/lib/access-control/defaults";
import type { AccessRole } from "@/features/auth/types/auth.types";

function adminRole(overrides: Partial<AccessRole> = {}): AccessRole {
  const role = DEFAULT_ROLES.find((entry) => entry.id === "admin");
  if (!role) {
    throw new Error("Default admin role is missing");
  }

  return {
    ...role,
    permissions: role.permissions.filter((permission) => permission !== "use_xray"),
    ...overrides,
  };
}

describe("access role permission migration", () => {
  it("grants newly added permissions to legacy system roles once", () => {
    const legacy = adminRole({ permissionVersion: undefined });
    const migrated = migrateAccessRolePermissions(legacy);

    expect(migrated.permissions).toContain("use_xray");
    expect(migrated.permissionVersion).toBe(ACCESS_ROLE_PERMISSION_VERSION);
  });

  it("keeps an explicit revocation after migration", () => {
    const migrated = adminRole({ permissionVersion: ACCESS_ROLE_PERMISSION_VERSION });

    expect(migrateAccessRolePermissions(migrated).permissions).not.toContain("use_xray");
  });

  it("does not inject unrelated permissions into custom system roles", () => {
    const custom = adminRole({ id: "tech_admin", system: true, permissionVersion: undefined });
    const migrated = migrateAccessRolePermissions(custom);

    expect(migrated.permissions).not.toContain("use_xray");
    expect(migrated.permissionVersion).toBe(ACCESS_ROLE_PERMISSION_VERSION);
  });

  it("leaves non-system roles untouched", () => {
    const custom = adminRole({ system: false, permissionVersion: undefined });

    expect(migrateAccessRolePermissions(custom)).toEqual(custom);
  });
});
