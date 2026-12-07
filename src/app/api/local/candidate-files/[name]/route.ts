import { NextResponse, type NextRequest } from "next/server";

import { requireApiPermission } from "@/features/auth/utils/require-api-permission";
import type { Candidate } from "@/features/candidates/types/candidate.types";
import { createCandidateAccessChecker } from "@/lib/access-control/candidate-access";
import { apiError, resolveAccessibleBaseIds } from "@/lib/local-db/api-helpers";
import { getCandidate, listCandidates } from "@/lib/local-db/candidate-db";
import {
  CANDIDATE_FILE_PATH_PREFIX,
  deleteCandidateFile,
  isCandidateFileStoredName,
  readCandidateFile,
  storedNameFromCandidateFilePath,
} from "@/lib/local-db/candidate-file-store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface RouteContext {
  params: Promise<{ name: string }>;
}

function belongsToCandidate(candidate: Candidate, filePath: string): boolean {
  return candidate.documents?.some(
    (document) => storedNameFromCandidateFilePath(document.filePath) === storedNameFromCandidateFilePath(filePath)
  );
}

async function readCandidateId(request: NextRequest): Promise<string | null> {
  const fromQuery = request.nextUrl.searchParams.get("candidateId");
  if (fromQuery) return fromQuery;

  try {
    const body = (await request.json()) as { candidateId?: unknown } | null;
    return typeof body?.candidateId === "string" ? body.candidateId : null;
  } catch {
    return null;
  }
}

export async function GET(request: NextRequest, context: RouteContext) {
  const auth = await requireApiPermission("view_candidates");
  if (!auth.ok) return auth.response;

  const { name } = await context.params;
  if (!isCandidateFileStoredName(name)) {
    return apiError("not_found", "File not found.", 404);
  }

  const filePath = `${CANDIDATE_FILE_PATH_PREFIX}${name}`;
  const accessible = await resolveAccessibleBaseIds(auth.principal);
  const access = await createCandidateAccessChecker(auth.principal, accessible);
  const candidateId = request.nextUrl.searchParams.get("candidateId") ?? undefined;

  let candidate: Candidate | null = null;
  if (candidateId) {
    const requested = await getCandidate(candidateId);
    if (requested && access.canAccess(requested) && belongsToCandidate(requested, filePath)) {
      candidate = requested;
    }
  } else {
    // Existing local callers only send the file name. Resolve ownership from the
    // documents of candidates the signed actor is allowed to see.
    const candidates = await listCandidates({ includeArchived: true, allowedBaseIds: accessible });
    candidate =
      candidates.find((entry) => access.canAccess(entry) && belongsToCandidate(entry, filePath)) ??
      null;
  }

  if (!candidate) return apiError("not_found", "File not found.", 404);

  const file = readCandidateFile(name);
  if (!file) return apiError("not_found", "File not found.", 404);

  return new NextResponse(new Uint8Array(file.bytes), {
    headers: {
      "content-type": file.mimeType,
      "content-length": String(file.bytes.length),
      "cache-control": "private, max-age=3600",
      "content-disposition": `inline; filename="${name}"`,
    },
  });
}

export async function DELETE(request: NextRequest, context: RouteContext) {
  const auth = await requireApiPermission("edit_candidates");
  if (!auth.ok) return auth.response;

  const { name } = await context.params;
  if (!isCandidateFileStoredName(name)) {
    return apiError("not_found", "File not found.", 404);
  }

  const filePath = `${CANDIDATE_FILE_PATH_PREFIX}${name}`;
  const accessible = await resolveAccessibleBaseIds(auth.principal);
  const access = await createCandidateAccessChecker(auth.principal, accessible);
  const candidateId = await readCandidateId(request);

  let candidate: Candidate | null = null;
  if (candidateId) {
    const requested = await getCandidate(candidateId);
    if (requested && access.canAccess(requested) && belongsToCandidate(requested, filePath)) {
      candidate = requested;
    }
  } else {
    const candidates = await listCandidates({ includeArchived: true, allowedBaseIds: accessible });
    candidate =
      candidates.find((entry) => access.canAccess(entry) && belongsToCandidate(entry, filePath)) ??
      null;
  }

  if (!candidate) return apiError("not_found", "File not found.", 404);

  deleteCandidateFile(filePath);
  return NextResponse.json({ data: { removed: true } });
}
