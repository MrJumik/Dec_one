export { ACCESS_MODULES, getModulePermissions, getPermissionModule } from "./modules";
export {
  buildDefaultRoles,
  DEFAULT_ROLES,
  defaultScopeForRole,
  normalizeRole,
} from "./defaults";
export {
  canAccessModule,
  hasAccessPermission,
  hasAllAccessPermissions,
  hasAnyAccessPermission,
  resolveEffectiveAccess,
} from "./effective-permissions";
export { filterByDataScope, isSubjectInScope } from "./scopes";
export { buildScopeSubject } from "./subjects";
export { useAccessControlStore } from "./store";
export type { AuditActor, CreateRoleInput, UpdateRoleInput } from "./store";
export { useAuditLogger, useEffectiveAccess, useScopedItem, useScopedList } from "./hooks";
export type {
  AccessResolutionInput,
  EffectiveAccess,
  ResolvedScope,
  ScopeActor,
  ScopeContext,
  ScopeSubject,
  ScopeUser,
} from "./types";
