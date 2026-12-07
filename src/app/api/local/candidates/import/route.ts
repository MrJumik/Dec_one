import { NextResponse, type NextRequest } from "next/server";

import { analyticsActorFromPrincipal } from "@/features/analytics/utils/analytics-actor";
import { requireApiPermission } from "@/features/auth/utils/require-api-permission";
import { insertCandidates } from "@/lib/local-db/candidate-db";
import { apiError, resolveAccessibleBaseIds } from "@/lib/local-db/api-helpers";
import { canAccessBase } from "@/features/candidates/utils/candidate-access";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  const auth = await requireApiPermission("create_candidates");
  if (!auth.ok) return auth.response;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return apiError("invalid_request", "Invalid request body.", 400);
  }

  const values = (body as { candidates?: unknown })?.candidates;
  if (!Array.isArray(values)) {
    return apiError("invalid_request", "Expected a candidates array.", 400);
  }

  const accessible = await resolveAccessibleBaseIds(auth.principal);
  const allowed = values.filter((value) => {
    const base = (value as { base?: unknown })?.base;
    return typeof base === "string" && canAccessBase(base, accessible);
  });

  const result = await insertCandidates(allowed, analyticsActorFromPrincipal(auth.principal));
  return NextResponse.json({ data: result });
}
