import type { BridgeDepartment } from "@/features/bridge/types/bridge.types";

/**
 * Server-owned organization catalog for the bridge API.
 *
 * `eng` deliberately has two parents and exists exactly once. Access to a
 * candidate base is still granted per user/vacancy, never inherited from a
 * parent department automatically.
 */
export const BRIDGE_DEPARTMENTS: readonly BridgeDepartment[] = [
  {
    id: "dec",
    name: "Dec 1",
    description: "Group unit for BU, RnD and Eng hiring.",
    kind: "group",
    parentIds: [],
    baseIds: ["dec_1"],
    legacyDepartmentNames: [],
    sortOrder: 1,
  },
  {
    id: "prod",
    name: "Mass",
    description: "Group unit for mass hiring.",
    kind: "group",
    parentIds: [],
    baseIds: ["mass"],
    legacyDepartmentNames: [],
    sortOrder: 2,
  },
  {
    id: "rnd",
    name: "RnD",
    description: "Research and development unit.",
    kind: "unit",
    parentIds: ["dec"],
    baseIds: ["dec_1"],
    legacyDepartmentNames: ["R&D", "RnD", "Дослідження та розробки"],
    sortOrder: 3,
  },
  {
    id: "bu",
    name: "BU",
    description: "Business unit.",
    kind: "unit",
    parentIds: ["dec"],
    baseIds: ["dec_1"],
    legacyDepartmentNames: ["BU", "Бізнес-підрозділи", "Продукт"],
    sortOrder: 4,
  },
  {
    id: "eng",
    name: "Eng",
    description: "Engineering unit shared by Dec and Prod.",
    kind: "unit",
    parentIds: ["dec", "prod"],
    baseIds: ["dec_1", "mass"],
    legacyDepartmentNames: ["Eng", "Інженерія", "Engineering"],
    sortOrder: 5,
  },
  {
    id: "mass",
    name: "Mass",
    description: "Mass hiring unit.",
    kind: "unit",
    parentIds: ["prod"],
    baseIds: ["mass"],
    legacyDepartmentNames: ["Mass", "Mass Hiring", "Виробництво", "Масовий найм"],
    sortOrder: 6,
  },
];
