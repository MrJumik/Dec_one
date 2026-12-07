import { describe, expect, it } from "vitest";

import type { Permission } from "@/features/auth/types/auth.types";
import {
  hasBridgeAccess,
  missingBridgeScopePermissions,
} from "./bridge.types";

function permissions(...values: Permission[]): ReadonlySet<Permission> {
  return new Set(values);
}

describe("bridge access helpers", () => {
  it("grants admins through manage_integrations", () => {
    expect(hasBridgeAccess(permissions("manage_integrations"))).toBe(true);
  });

  it("grants individually granted users through use_bridge", () => {
    expect(hasBridgeAccess(permissions("use_bridge"))).toBe(true);
  });

  it("denies users without Bridge access", () => {
    expect(hasBridgeAccess(permissions("view_candidates", "create_candidates"))).toBe(false);
  });

  it("reports missing scope permissions once", () => {
    expect(
      missingBridgeScopePermissions(
        permissions("use_bridge", "create_candidates")
      )
    ).toEqual(["view_positions"]);
  });

  it("reports no missing permissions for a fully granted user", () => {
    expect(
      missingBridgeScopePermissions(
        permissions("use_bridge", "view_positions", "create_candidates")
      )
    ).toEqual([]);
  });
});
