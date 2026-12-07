import { NextResponse, type NextRequest } from "next/server";

import {
  getAnalyticsProcessRules,
  validateRejectionReason,
} from "@/features/analytics/services/analytics-process-rules.service";
import { analyticsActorFromPrincipal } from "@/features/analytics/utils/analytics-actor";
import type { ServerPrincipal } from "@/features/auth/utils/require-api-permission";
import { requireApiPermission } from "@/features/auth/utils/require-api-permission";
import {
  ensureBridgeDepartments,
  resolvePositionDepartmentIds,
} from "@/features/bridge/services/department-catalog.service";
import type { Candidate } from "@/features/candidates/types/candidate.types";
import type { Position } from "@/features/positions/types/position.types";
import { withVacancyBaseDefaults } from "@/features/positions/utils/position-helpers";
import { resolveVacancyBase } from "@/features/positions/utils/vacancy-base";
import { createServerEntityAccess } from "@/lib/access-control/server-scope";
import { isCandidatePayload, listCandidates } from "@/lib/local-db/candidate-db";
import { listLocalEntities } from "@/lib/local-db/app-state-db";
import { createPersistedCandidate } from "@/lib/local-db/candidate-create";
import {
  apiError,
  assertBaseAccess,
  resolveAccessibleBaseIds,
} from "@/lib/local-db/api-helpers";
import {
  candidateAccessDenied,
  createCandidateAccessChecker,
} from "@/lib/access-control/candidate-access";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type ResolvedCandidate =
  | { ok: true; candidate: Candidate }
  | { ok: false; response: ReturnType<typeof apiError> };

/**
 * Candidate forms submit a vacancy. Resolve the stable vacancy/department/base
 * ids on the server so a stale or inaccessible vacancy cannot assign a
 * candidate to the wrong base or poison analytics dimensions.
 */
async function withResolvedDimensions(
  candidate: Candidate,
  principal: ServerPrincipal,
  accessibleBaseIds: string[] | null
): Promise<ResolvedCandidate> {
  const positionAccess = await createServerEntityAccess(principal);
  const positions = (await listLocalEntities<Position>("positions")).map(withVacancyBaseDefaults);
  const position = positions.find(
    (item) => item.name === candidate.position && positionAccess.canAccessPosition(item.id)
  );

  if (!position) {
    const { vacancyId: _ignoredVacancyId, ...rest } = candidate;
    void _ignoredVacancyId;
    return { ok: true, candidate: rest };
  }

  const vacancyBase = resolveVacancyBase(position, accessibleBaseIds, candidate.base);
  if (!vacancyBase.ok) {
    return {
      ok: false,
      response: apiError(vacancyBase.code, vacancyBase.message, 403),
    };
  }

  const departments = await ensureBridgeDepartments();
  const departmentIds = resolvePositionDepartmentIds(departments, position.departmentId ?? position.department);

  return {
    ok: true,
    candidate: {
      ...candidate,
      base: vacancyBase.baseId,
      vacancyId: position.id,
      departmentId: candidate.departmentId ?? departmentIds[0],
    },
  };
}

export async function GET(request: NextRequest) {
  const auth = await requireApiPermission("view_candidates");
  if (!auth.ok) return auth.response;

  const params = request.nextUrl.searchParams;
  const accessibleBaseIds = await resolveAccessibleBaseIds(auth.principal);
  const access = await createCandidateAccessChecker(auth.principal, accessibleBaseIds);

  const candidates = await listCandidates({
    includeArchived: params.get("includeArchived") === "true",
    search: params.get("search") ?? undefined,
    baseId: params.get("baseId") ?? undefined,
    keywords: params.get("keywords") ?? undefined,
    allowedBaseIds: accessibleBaseIds,
  });

  return NextResponse.json({ data: candidates.filter((candidate) => access.canAccess(candidate)) });
}

export async function POST(request: NextRequest) {
  const auth = await requireApiPermission("create_candidates");
  if (!auth.ok) return auth.response;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return apiError("invalid_request", "Invalid request body.", 400);
  }

  if (!isCandidatePayload(body)) {
    return apiError("invalid_candidate", "Candidate payload is invalid.", 400);
  }

  const accessibleBaseIds = await resolveAccessibleBaseIds(auth.principal);
  const resolved = await withResolvedDimensions(body as Candidate, auth.principal, accessibleBaseIds);
  if (!resolved.ok) return resolved.response;
  const candidate = resolved.candidate;
  const baseDenied = assertBaseAccess(candidate.base, accessibleBaseIds);
  if (baseDenied) return baseDenied;

  const access = await createCandidateAccessChecker(auth.principal, accessibleBaseIds);
  if (!access.canAccess(candidate)) return candidateAccessDenied();

  const rejectionError = validateRejectionReason(candidate, await getAnalyticsProcessRules());
  if (rejectionError) {
    return apiError("rejection_reason_required", rejectionError, 400);
  }

  try {
    const result = await createPersistedCandidate({
      candidate,
      access,
      accessibleBaseIds,
      allowDuplicate: request.nextUrl.searchParams.get("allowDuplicate") === "true",
      actor: analyticsActorFromPrincipal(auth.principal),
    });

    if (!result.success) {
      return NextResponse.json(
        {
          code: "DUPLICATE_CANDIDATE",
          message: "Duplicate candidate found.",
          candidate: result.duplicate.candidate,
        },
        { status: 409 }
      );
    }

    return NextResponse.json({ data: result.candidate }, { status: 201 });
  } catch {
    return apiError("persistence_failed", "Could not save the candidate.", 500);
  }
}
