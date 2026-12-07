import { NextResponse, type NextRequest } from "next/server";

import { requireApiPermission } from "@/features/auth/utils/require-api-permission";
import type {
  CandidateInteraction,
  CandidateInteractionType,
} from "@/features/candidates/types/candidate-interaction.types";
import type { CandidateStage } from "@/features/candidates/types/candidate.types";
import {
  candidateAccessDenied,
  createCandidateAccessChecker,
} from "@/lib/access-control/candidate-access";
import { appendInteraction, getCandidate } from "@/lib/local-db/candidate-db";
import { apiError } from "@/lib/local-db/api-helpers";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface RouteContext {
  params: Promise<{ id: string }>;
}

const INTERACTION_TYPES: ReadonlySet<string> = new Set<CandidateInteractionType>([
  "candidate_created",
  "stage_changed",
  "base_changed",
  "profile_updated",
  "comment_added",
  "comment_updated",
  "comment_deleted",
  "resume_uploaded",
  "keyword_added",
  "keyword_updated",
  "keyword_removed",
]);

const STAGES: ReadonlySet<string> = new Set<CandidateStage>([
  "created",
  "applied",
  "interview",
  "hm_interview",
  "security_check",
  "offer",
  "onboarding",
  "hired",
  "rejected",
]);

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function readNullableString(value: unknown, maxLength = 200): string | null | undefined {
  if (value === undefined || value === null) return null;
  if (typeof value !== "string" || value.length > maxLength) return undefined;
  return value;
}

function readStage(value: unknown): CandidateStage | null | undefined {
  if (value === undefined || value === null) return null;
  return typeof value === "string" && STAGES.has(value) ? (value as CandidateStage) : undefined;
}

export async function POST(request: NextRequest, context: RouteContext) {
  const auth = await requireApiPermission("edit_candidates");
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  const candidate = await getCandidate(id);
  if (!candidate) return apiError("not_found", "Candidate not found.", 404);

  const access = await createCandidateAccessChecker(auth.principal);
  if (!access.canAccess(candidate)) return candidateAccessDenied();

  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return apiError("invalid_request", "Invalid request body.", 400);
  }

  if (!isPlainRecord(raw)) {
    return apiError("invalid_interaction", "Interaction payload is invalid.", 400);
  }

  const allowedKeys = new Set([
    "id",
    "candidateId",
    "type",
    "actorId",
    "actorName",
    "createdAt",
    "stage",
    "fromStage",
    "toStage",
    "targetStage",
    "fromBase",
    "toBase",
    "details",
    "commentId",
    "content",
  ]);
  if (Object.keys(raw).some((key) => !allowedKeys.has(key))) {
    return apiError("invalid_interaction", "Interaction payload contains a restricted field.", 400);
  }

  if (typeof raw.id !== "string" || !raw.id || raw.candidateId !== id) {
    return apiError("invalid_interaction", "Interaction payload is invalid.", 400);
  }
  if (typeof raw.type !== "string" || !INTERACTION_TYPES.has(raw.type)) {
    return apiError("invalid_interaction", "Interaction type is invalid.", 400);
  }

  const stage = readStage(raw.stage);
  const fromStage = readStage(raw.fromStage);
  const toStage = readStage(raw.toStage);
  const targetStage = readStage(raw.targetStage);
  const details = readNullableString(raw.details, 4000);
  const commentId = readNullableString(raw.commentId, 128);
  const content = readNullableString(raw.content, 4000);
  const fromBase = readNullableString(raw.fromBase, 64);
  const toBase = readNullableString(raw.toBase, 64);
  if (
    stage === undefined ||
    fromStage === undefined ||
    toStage === undefined ||
    targetStage === undefined ||
    details === undefined ||
    commentId === undefined ||
    content === undefined ||
    fromBase === undefined ||
    toBase === undefined
  ) {
    return apiError("invalid_interaction", "Interaction payload is invalid.", 400);
  }

  const interaction: CandidateInteraction = {
    id: raw.id,
    candidateId: id,
    type: raw.type as CandidateInteractionType,
    // Audit actors are resolved from the signed server principal, never from the request.
    actorId: auth.principal.userId,
    actorName: auth.principal.actorName,
    createdAt: typeof raw.createdAt === "string" ? raw.createdAt : new Date().toISOString(),
    stage,
    ...(fromStage ? { fromStage } : {}),
    ...(toStage ? { toStage } : {}),
    ...(targetStage ? { targetStage } : {}),
    ...(fromBase ? { fromBase } : {}),
    ...(toBase ? { toBase } : {}),
    ...(details ? { details } : {}),
    ...(commentId ? { commentId } : {}),
    ...(content ? { content } : {}),
  };

  return NextResponse.json({ data: await appendInteraction(interaction) });
}
