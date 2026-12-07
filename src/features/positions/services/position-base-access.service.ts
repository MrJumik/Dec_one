import type { ServerPrincipal } from "@/features/auth/utils/require-api-permission";
import { normalizeCandidateBaseIds } from "@/features/candidates/constants/candidate-bases";
import { createServerEntityAccess } from "@/lib/access-control/server-scope";
import { resolveAccessibleBaseIds } from "@/lib/local-db/api-helpers";
import { listLocalEntities, upsertLocalEntities } from "@/lib/local-db/app-state-db";

export type PositionBaseUpdateResult =
  | { ok: true; position: Record<string, unknown> }
  | { ok: false; status: number; code: string; message: string };

/**
 * Updates only a vacancy's base binding. Both the current and the updated
 * record are checked against the same server scope used by RSC pages and the
 * entities API, so a direct request cannot escape base or ownership grants.
 */
export async function updatePositionBases(
  principal: ServerPrincipal,
  positionId: string,
  rawBaseIds: unknown
): Promise<PositionBaseUpdateResult> {
  const access = await createServerEntityAccess(principal);
  const positions = await listLocalEntities<Record<string, unknown>>("positions");
  const existing = positions.find((position) => position.id === positionId);

  if (!existing || !access.canAccessEntity("positions", existing)) {
    return { ok: false, status: 404, code: "not_found", message: "Vacancy not found." };
  }

  if (!Array.isArray(rawBaseIds)) {
    return {
      ok: false,
      status: 400,
      code: "invalid_payload",
      message: "At least one valid base is required.",
    };
  }

  const baseIds = normalizeCandidateBaseIds(rawBaseIds) ?? [];
  if (baseIds.length === 0) {
    return {
      ok: false,
      status: 400,
      code: "invalid_payload",
      message: "At least one valid base is required.",
    };
  }
  const accessibleBaseIds = await resolveAccessibleBaseIds(principal);

  if (accessibleBaseIds && baseIds.some((baseId) => !accessibleBaseIds.includes(baseId))) {
    return {
      ok: false,
      status: 403,
      code: "forbidden",
      message: "You cannot assign this vacancy to an inaccessible base.",
    };
  }

  const updated: Record<string, unknown> = { ...existing, baseIds };
  if (!access.canAccessEntity("positions", updated)) {
    return {
      ok: false,
      status: 403,
      code: "forbidden",
      message: "You do not have access to this vacancy.",
    };
  }

  await upsertLocalEntities("positions", [updated]);
  return { ok: true, position: updated };
}
