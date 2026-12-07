import { describe, expect, it } from "vitest";

import { BRIDGE_DEPARTMENTS } from "@/features/bridge/constants/bridge-departments";
import {
  findDepartment,
  resolveDepartmentScope,
  resolvePositionDepartmentIds,
} from "@/features/bridge/services/department-catalog.service";

describe("bridge department catalog", () => {
  it("keeps a single Eng unit with two parents", () => {
    const eng = BRIDGE_DEPARTMENTS.filter((department) => department.id === "eng");
    expect(eng).toHaveLength(1);
    expect(eng[0].parentIds).toEqual(["dec", "prod"]);
  });

  it("resolves descendants without duplicating shared children", () => {
    expect(resolveDepartmentScope(BRIDGE_DEPARTMENTS, "dec")).toEqual([
      "dec",
      "rnd",
      "bu",
      "eng",
    ]);
    expect(resolveDepartmentScope(BRIDGE_DEPARTMENTS, "prod")).toEqual([
      "prod",
      "eng",
      "mass",
    ]);
  });

  it("maps legacy position department names to catalog ids", () => {
    expect(findDepartment(BRIDGE_DEPARTMENTS, "Інженерія")?.id).toBe("eng");
    expect(resolvePositionDepartmentIds(BRIDGE_DEPARTMENTS, "Виробництво")).toEqual(["mass"]);
  });
});
