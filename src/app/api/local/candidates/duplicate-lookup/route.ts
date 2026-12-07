import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";

import { requireApiPermission } from "@/features/auth/utils/require-api-permission";
import { createCandidateAccessChecker } from "@/lib/access-control/candidate-access";
import { toDuplicateLookupRecord } from "@/lib/duplicate-detection/duplicate-lookup";
import {
  isPhoneSearchable,
  phonesMatch,
} from "@/lib/duplicate-detection/normalize-phone";
import type { DuplicateMatch } from "@/lib/duplicate-detection/types";
import { listCandidates } from "@/lib/local-db/candidate-db";
import { apiError } from "@/lib/local-db/api-helpers";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const lookupSchema = z.object({
  phone: z.string().trim().optional(),
  email: z.string().trim().optional(),
  fullName: z.string().trim().optional(),
  position: z.string().trim().optional(),
  excludeCandidateId: z.string().optional(),
});

function normalizeIdentity(value: string | undefined): string {
  return (value ?? "").toLocaleLowerCase().replace(/\s+/g, " ").trim();
}

/**
 * Duplicate checks intentionally span every logical base. Records outside the
 * caller's access are projected to identity-only fields server-side.
 */
export async function POST(request: NextRequest) {
  const auth = await requireApiPermission("view_candidates");
  if (!auth.ok) return auth.response;

  const parsed = lookupSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return apiError("invalid_request", "Invalid duplicate lookup request.", 400);

  const { phone, email, fullName, position, excludeCandidateId } = parsed.data;
  const normalizedFullName = normalizeIdentity(fullName);
  const normalizedPosition = normalizeIdentity(position);
  if (!phone && !email && !normalizedFullName) {
    return NextResponse.json({ data: null });
  }

  const candidates = await listCandidates({ includeArchived: true });
  const access = await createCandidateAccessChecker(auth.principal);

  const eligible = candidates.filter((candidate) => candidate.id !== excludeCandidateId);
  const byPhone = phone && isPhoneSearchable(phone)
    ? eligible.find((candidate) => phonesMatch(candidate.phone, phone))
    : undefined;
  const byEmail = email
    ? eligible.find(
        (candidate) => candidate.email.trim().toLowerCase() === email.trim().toLowerCase()
      )
    : undefined;
  const byFullName = normalizedFullName
    ? eligible.find(
        (candidate) =>
          normalizeIdentity(candidate.fullName) === normalizedFullName &&
          (!normalizedPosition ||
            !normalizeIdentity(candidate.position) ||
            normalizeIdentity(candidate.position) === normalizedPosition)
      )
    : undefined;
  const match = byPhone ?? byEmail ?? byFullName;

  if (!match) {
    return NextResponse.json({ data: null });
  }

  const matchedBy = byPhone
    ? "phone"
    : byEmail
      ? "email"
      : "fullName";
  const result: DuplicateMatch = {
    candidateId: match.id,
    matchedBy,
    candidate: toDuplicateLookupRecord(match, access.canAccess(match)),
  };

  return NextResponse.json({ data: result });
}
