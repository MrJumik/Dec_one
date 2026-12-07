import { describe, expect, it, vi } from "vitest";

import type { AccessRole } from "@/features/auth/types/auth.types";

const { listLocalEntities } = vi.hoisted(() => ({
  listLocalEntities: vi.fn(),
}));

vi.mock("@/lib/local-db/app-state-db", () => ({ listLocalEntities }));

import {
  ACCESS_ROLE_PERMISSION_VERSION,
  DEFAULT_ROLES,
} from "@/lib/access-control/defaults";
import { loadServerRoles } from "@/lib/access-control/server-roles";

function adminRole(overrides: Partial<AccessRole> = {}): AccessRole {
  const role = DEFAULT_ROLES.find((entry) => entry.id === "admin");
  if (!role) {
    throw new Error("Default admin role is missing");
  }

  return { ...role, ...overrides };
}

describe("loadServerRoles", () => {
  it("uses persisted role permissions instead of default role permissions", async () => {
    listLocalEntities.mockResolvedValueOnce([
      adminRole({
        permissions: DEFAULT_ROLES.find((role) => role.id === "admin")!.permissions.filter(
          (permission) => permission !== "use_xray"
        ),
        permissionVersion: ACCESS_ROLE_PERMISSION_VERSION,
      }),
    ]);

    const roles = await loadServerRoles();
    const admin = roles.find((role) => role.id === "admin");

    expect(admin?.permissions).not.toContain("use_xray");
  });

  it("migrates legacy persisted system roles once", async () => {
    listLocalEntities.mockResolvedValueOnce([
      adminRole({
        permissions: DEFAULT_ROLES.find((role) => role.id === "admin")!.permissions.filter(
          (permission) => permission !== "use_xray"
        ),
        permissionVersion: undefined,
      }),
    ]);

    const roles = await loadServerRoles();
    const admin = roles.find((role) => role.id === "admin");

    expect(admin?.permissions).toContain("use_xray");
    expect(admin?.permissionVersion).toBe(ACCESS_ROLE_PERMISSION_VERSION);
  });

  it("falls back to defaults when persisted roles cannot be read", async () => {
    listLocalEntities.mockRejectedValueOnce(new Error("database unavailable"));

    const roles = await loadServerRoles();
    const admin = roles.find((role) => role.id === "admin");

    expect(admin?.permissions).toContain("use_xray");
  });
});
