import { NextResponse } from "next/server";
import { z } from "zod";

import { requireBridgeScope } from "@/features/bridge/services/bridge-auth.service";
import { createCandidateAccessChecker } from "@/lib/access-control/candidate-access";
import {
  findExistingBridgeCandidate,
  toBridgeExistingCandidate,
} from "@/lib/duplicate-detection/bridge-candidate-lookup";
import { resolveAccessibleBaseIds } from "@/lib/local-db/api-helpers";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const lookupSchema = z.object({
  profileUrl: z.string().trim().optional(),
  phone: z.string().trim().optional(),
  email: z.string().trim().optional(),
});

/**
 * Read-only duplicate check for the extension. It reuses `candidates:create`
 * so already-issued keys keep working, and it spans every base so a candidate
 * is never created twice. Restricted records expose identity only.
 */
export async function GET(request: Request): Promise<NextResponse> {
  const auth = await requireBridgeScope(request, "candidates:create");
  if (!auth.ok) return auth.response;

  const params = Object.fromEntries(new URL(request.url).searchParams.entries());
  const parsed = lookupSchema.safeParse(params);
  if (!parsed.success) {
    return NextResponse.json(
      { code: "invalid_request", message: "Invalid lookup request." },
      { status: 400 }
    );
  }

  const match = await findExistingBridgeCandidate(parsed.data);
  if (!match) return NextResponse.json({ data: null });

  const accessibleBaseIds = await resolveAccessibleBaseIds(auth.principal);
  const access = await createCandidateAccessChecker(auth.principal, accessibleBaseIds);

  return NextResponse.json({
    data: toBridgeExistingCandidate(match, access.canAccess(match.candidate)),
  });
}
