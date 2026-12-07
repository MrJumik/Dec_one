import type { Permission } from "@/features/auth/types/auth.types";

export const BRIDGE_API_SCOPES = [
  "departments:read",
  "vacancies:read",
  "candidates:create",
] as const;

export type BridgeApiScope = (typeof BRIDGE_API_SCOPES)[number];

export const BRIDGE_SCOPE_PERMISSIONS: Readonly<Record<BridgeApiScope, Permission>> = {
  "departments:read": "view_positions",
  "vacancies:read": "view_positions",
  "candidates:create": "create_candidates",
};

export function isBridgeApiScope(value: unknown): value is BridgeApiScope {
  return typeof value === "string" && (BRIDGE_API_SCOPES as readonly string[]).includes(value);
}

/** Admins and individually granted users can connect the bridge. */
export function hasBridgeAccess(permissions: ReadonlySet<Permission>): boolean {
  return permissions.has("use_bridge") || permissions.has("manage_integrations");
}

/** Scopes issued to every Bridge key; returns the permissions the actor lacks. */
export function missingBridgeScopePermissions(
  permissions: ReadonlySet<Permission>
): Permission[] {
  return [...new Set(Object.values(BRIDGE_SCOPE_PERMISSIONS))].filter(
    (permission) => !permissions.has(permission)
  );
}

export interface BridgeApiKeyRecord {
  id: string;
  name: string;
  keyPrefix: string;
  userId: string;
  scopes: BridgeApiScope[];
  status: "active" | "revoked";
  createdAt: string;
  createdBy: string;
  expiresAt: string | null;
  revokedAt: string | null;
  lastUsedAt: string | null;
}

export interface BridgeDepartment {
  id: string;
  name: string;
  description: string;
  kind: "group" | "unit";
  /** Multiple parents are intentional: Eng belongs to both Dec and Prod. */
  parentIds: string[];
  baseIds: string[];
  /** Legacy free-text `Position.department` values mapped to this unit. */
  legacyDepartmentNames: string[];
  sortOrder: number;
}
