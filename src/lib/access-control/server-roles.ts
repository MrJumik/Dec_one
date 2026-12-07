import type { AccessRole } from "@/features/auth/types/auth.types";
import { DEFAULT_ROLES, normalizeRole } from "@/lib/access-control/defaults";
import { listLocalEntities } from "@/lib/local-db/app-state-db";

/**
 * Server-side authorization must see the same role edits as the client.
 * Persisted records override defaults by id; legacy records are migrated once
 * so newly introduced permissions are not lost.
 */
export async function loadServerRoles(): Promise<AccessRole[]> {
  const roles = new Map<string, AccessRole>();

  for (const role of DEFAULT_ROLES) {
    roles.set(role.id, normalizeRole(role));
  }

  try {
    const persisted = await listLocalEntities<AccessRole>("roles");
    for (const role of persisted) {
      roles.set(role.id, normalizeRole(role));
    }
  } catch (error) {
    console.warn("[AccessControl] Could not read persisted roles:", error);
  }

  return [...roles.values()];
}
