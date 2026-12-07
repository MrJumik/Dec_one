import { PERMISSIONS } from "@/features/auth/constants/roles-permissions";
import type { Permission, PermissionModule } from "@/features/auth/types/auth.types";

export interface AccessModuleDefinition {
  id: PermissionModule;
  permissions: Permission[];
  hasDataScope: boolean;
}

const DATA_SCOPE_MODULE_IDS = new Set<PermissionModule>([
  "candidates",
  "applications",
  "positions",
  "tasks",
  "analytics",
]);

const MODULE_IDS = [...new Set(PERMISSIONS.map((permission) => permission.module))];

export const ACCESS_MODULES: AccessModuleDefinition[] = MODULE_IDS.map((id) => ({
  id,
  permissions: PERMISSIONS.filter((permission) => permission.module === id).map(
    (permission) => permission.id
  ),
  hasDataScope: DATA_SCOPE_MODULE_IDS.has(id),
}));

export function getModulePermissions(module: PermissionModule): Permission[] {
  return ACCESS_MODULES.find((entry) => entry.id === module)?.permissions ?? [];
}

export function getPermissionModule(permission: Permission): PermissionModule | null {
  return PERMISSIONS.find((entry) => entry.id === permission)?.module ?? null;
}
