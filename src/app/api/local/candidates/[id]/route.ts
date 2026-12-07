import { NextResponse, type NextRequest } from "next/server";

import {
  getAnalyticsProcessRules,
  validateRejectionReason,
} from "@/features/analytics/services/analytics-process-rules.service";
import { analyticsActorFromPrincipal } from "@/features/analytics/utils/analytics-actor";
import { requireApiPermission } from "@/features/auth/utils/require-api-permission";
import type { Candidate } from "@/features/candidates/types/candidate.types";
import { PIPELINE_STAGES } from "@/features/pipeline/constants/pipeline-stages";
import type { WorkflowActor } from "@/features/workflow/types/workflow.types";
import {
  candidateAccessDenied,
  createCandidateAccessChecker,
} from "@/lib/access-control/candidate-access";
import {
  appendInteraction,
  getCandidate,
  removeCandidate,
  setArchived,
  updateCandidate,
} from "@/lib/local-db/candidate-db";
import { apiError, resolveAccessibleBaseIds } from "@/lib/local-db/api-helpers";
import { listPersistedPipelineStages } from "@/lib/local-db/pipeline-stage-db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface RouteContext {
  params: Promise<{ id: string }>;
}

interface PatchBody {
  action?: "archive" | "restore";
  updates?: Partial<Candidate>;
  actor?: WorkflowActor;
}

const FORBIDDEN_UPDATE_KEYS = new Set([
  "id",
  "role",
  "permissions",
  "allowPermissions",
  "denyPermissions",
  "effectivePermissions",
  "dataScopes",
  "customScopes",
  "allowedBaseIds",
  "isAuthenticated",
  "authenticated",
]);

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

async function getActiveStageIds(baseId: string): Promise<string[]> {
  const persisted = await listPersistedPipelineStages(baseId);

  // An unconfigured base still uses the bootstrap catalog until the UI seeds it.
  return persisted.length > 0
    ? persisted.filter((stage) => stage.isActive).map((stage) => stage.id)
    : [...PIPELINE_STAGES];
}

export async function GET(request: NextRequest, context: RouteContext) {
  const auth = await requireApiPermission("view_candidates");
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  const candidate = await getCandidate(id);
  if (!candidate) return apiError("not_found", "Candidate not found.", 404);

  const access = await createCandidateAccessChecker(auth.principal);
  if (!access.canAccess(candidate)) return candidateAccessDenied();

  return NextResponse.json({ data: candidate });
}

export async function PATCH(request: NextRequest, context: RouteContext) {
  let body: PatchBody;
  try {
    body = (await request.json()) as PatchBody;
  } catch {
    return apiError("invalid_request", "Invalid request body.", 400);
  }

  if (!isPlainRecord(body)) {
    return apiError("invalid_request", "Invalid request body.", 400);
  }
  if (body.action !== undefined && body.action !== "archive" && body.action !== "restore") {
    return apiError("invalid_request", "Invalid archive action.", 400);
  }
  if (body.updates !== undefined && !isPlainRecord(body.updates)) {
    return apiError("invalid_patch", "Candidate updates must be an object.", 400);
  }

  const updates = (body.updates ?? {}) as Partial<Candidate>;
  if (Object.keys(updates).some((key) => FORBIDDEN_UPDATE_KEYS.has(key))) {
    return apiError("invalid_patch", "Candidate updates contain a restricted field.", 400);
  }

  const permission =
    updates.stage !== undefined ? "change_candidate_stage" : "edit_candidates";
  const auth = await requireApiPermission(permission);
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  const existing = await getCandidate(id);
  if (!existing) return apiError("not_found", "Candidate not found.", 404);

  const accessible = await resolveAccessibleBaseIds(auth.principal);
  const access = await createCandidateAccessChecker(auth.principal, accessible);
  if (!access.canAccess(existing)) return candidateAccessDenied();
  if (Object.keys(updates).length > 0 && !access.canAccess({ ...existing, ...updates })) {
    return candidateAccessDenied();
  }

  const rejectionError = validateRejectionReason(
    { ...existing, ...updates },
    await getAnalyticsProcessRules()
  );
  if (rejectionError) {
    return apiError("rejection_reason_required", rejectionError, 400);
  }

  // The actor is always resolved from the authenticated server principal;
  // a browser-supplied actor must never be trusted for audit history.
  const analyticsActor = analyticsActorFromPrincipal(auth.principal);
  const actor: WorkflowActor = {
    userId: auth.principal.userId,
    userName: auth.principal.actorName,
    userInitials: auth.principal.actorName
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? "")
      .join(""),
    userAvatarColor: "bg-slate-500/15 text-slate-300",
  };

  if (body.action === "archive") {
    return NextResponse.json({ data: await setArchived(id, true, analyticsActor) });
  }
  if (body.action === "restore") {
    return NextResponse.json({ data: await setArchived(id, false, analyticsActor) });
  }

  // Candidates may remain on an archived or historical stage; only new moves
  // are checked against the active catalog of the candidate's base.
  if (updates.stage !== undefined && updates.stage !== existing.stage) {
    const targetStage = typeof updates.stage === "string" ? updates.stage : null;
    const targetBaseId = updates.base ?? existing.base;
    if (!targetStage || !(await getActiveStageIds(targetBaseId)).includes(targetStage)) {
      return apiError("invalid_stage", "Stage is not active for this base.", 400);
    }
  }

  const updated = await updateCandidate(id, updates, analyticsActor);
  if (!updated) return apiError("not_found", "Candidate not found.", 404);

  if (updates.stage && updates.stage !== existing.stage) {
    await appendInteraction({
      id: crypto.randomUUID(),
      candidateId: id,
      type: "stage_changed",
      actorId: actor.userId,
      actorName: actor.userName,
      createdAt: new Date().toISOString(),
      stage: updates.stage,
      fromStage: existing.stage,
      toStage: updates.stage,
    });
  }

  return NextResponse.json({ data: await getCandidate(id) });
}

export async function DELETE(request: NextRequest, context: RouteContext) {
  const auth = await requireApiPermission("delete_candidates");
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  const candidate = await getCandidate(id);
  if (!candidate) return apiError("not_found", "Candidate not found.", 404);

  const access = await createCandidateAccessChecker(auth.principal);
  if (!access.canAccess(candidate)) return candidateAccessDenied();

  return NextResponse.json({ data: { removed: await removeCandidate(id) } });
}
