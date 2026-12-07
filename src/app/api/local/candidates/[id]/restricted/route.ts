import { NextResponse, type NextRequest } from "next/server";

import { requireApiPermission } from "@/features/auth/utils/require-api-permission";
import type { RestrictedCandidateResponse } from "@/features/candidates/types/restricted-candidate.types";
import { createCandidateAccessChecker } from "@/lib/access-control/candidate-access";
import { getCandidate } from "@/lib/local-db/candidate-db";
import { apiError } from "@/lib/local-db/api-helpers";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface RouteContext {
  params: Promise<{ id: string }>;
}

/** Always returns an identity-only projection; never full candidate details. */
export async function GET(_request: NextRequest, context: RouteContext) {
  const auth = await requireApiPermission("view_candidates");
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  const candidate = await getCandidate(id);
  if (!candidate) return apiError("not_found", "Candidate not found.", 404);

  const access = await createCandidateAccessChecker(auth.principal);
  const response: RestrictedCandidateResponse = {
    data: {
      id: candidate.id,
      fullName: candidate.fullName,
      recruiter: candidate.recruiter,
    },
    restricted: !access.canAccess(candidate),
  };

  return NextResponse.json(response);
}
