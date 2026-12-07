import { BRIDGE_DEPARTMENTS } from "@/features/bridge/constants/bridge-departments";
import type { BridgeDepartment } from "@/features/bridge/types/bridge.types";
import {
  listLocalEntities,
  upsertLocalEntities,
} from "@/lib/local-db/app-state-db";

function normalize(value: string): string {
  return value.trim().toLocaleLowerCase();
}

function isBridgeDepartment(value: unknown): value is BridgeDepartment {
  if (!value || typeof value !== "object") return false;
  const record = value as Partial<BridgeDepartment>;
  return (
    typeof record.id === "string" &&
    typeof record.name === "string" &&
    (record.kind === "group" || record.kind === "unit") &&
    Array.isArray(record.parentIds) &&
    Array.isArray(record.baseIds) &&
    Array.isArray(record.legacyDepartmentNames)
  );
}

function sortDepartments(departments: readonly BridgeDepartment[]): BridgeDepartment[] {
  return [...departments].sort(
    (left, right) => left.sortOrder - right.sortOrder || left.name.localeCompare(right.name)
  );
}

/**
 * Reads the persisted organization catalog and fills missing units from the
 * static catalog. Existing rows are never overwritten or removed.
 */
export async function ensureBridgeDepartments(): Promise<BridgeDepartment[]> {
  const stored = (await listLocalEntities<unknown>("departments")).filter(isBridgeDepartment);
  const knownIds = new Set(stored.map((department) => department.id));
  const missing = BRIDGE_DEPARTMENTS.filter((department) => !knownIds.has(department.id));

  if (missing.length > 0) {
    await upsertLocalEntities("departments", missing);
  }

  return sortDepartments([...stored, ...missing]);
}

export function findDepartment(
  departments: readonly BridgeDepartment[],
  idOrName: string
): BridgeDepartment | null {
  const needle = normalize(idOrName);

  return (
    departments.find((department) => normalize(department.id) === needle) ??
    departments.find(
      (department) =>
        normalize(department.name) === needle ||
        department.legacyDepartmentNames.some((name) => normalize(name) === needle)
    ) ??
    null
  );
}

/** Includes the requested unit and every transitive child, without duplicating Eng. */
export function resolveDepartmentScope(
  departments: readonly BridgeDepartment[],
  idOrName: string
): string[] | null {
  const root = findDepartment(departments, idOrName);
  if (!root) return null;

  const result = new Set<string>([root.id]);
  let changed = true;

  while (changed) {
    changed = false;
    for (const department of departments) {
      if (result.has(department.id)) continue;
      if (department.parentIds.some((parentId) => result.has(parentId))) {
        result.add(department.id);
        changed = true;
      }
    }
  }

  return [...result];
}

export function resolvePositionDepartmentIds(
  departments: readonly BridgeDepartment[],
  departmentName: string | undefined
): string[] {
  const needle = normalize(departmentName ?? "");
  if (!needle) return [];

  return departments
    .filter((department) => {
      if (normalize(department.name) === needle) return true;
      if (normalize(department.id) === needle) return true;
      return department.legacyDepartmentNames.some((name) => normalize(name) === needle);
    })
    .map((department) => department.id);
}
