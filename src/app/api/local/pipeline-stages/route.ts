import { NextResponse, type NextRequest } from "next/server";

import { requireApiPermission, readServerPrincipal } from "@/features/auth/utils/require-api-permission";
import { isCandidateBaseId } from "@/features/candidates/constants/candidate-bases";
import {
  PIPELINE_STAGE_CATEGORIES,
  UNKNOWN_STAGE_ID,
  type PipelineStageCategory,
  type PipelineStageDefinition,
} from "@/features/pipeline/types/pipeline-stage.types";
import { apiError, assertBaseAccess, resolveAccessibleBaseIds } from "@/lib/local-db/api-helpers";
import {
  listPersistedPipelineStages,
  upsertPersistedPipelineStages,
} from "@/lib/local-db/pipeline-stage-db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const STAGE_ID_PATTERN = /^[a-zA-Z0-9][a-zA-Z0-9_-]{0,63}$/;
const CATEGORIES: ReadonlySet<string> = new Set<string>(PIPELINE_STAGE_CATEGORIES);

function wantsInactive(value: string | null): boolean {
  return value === "true" || value === "1";
}

type ParseResult =
  | { ok: true; stage: PipelineStageDefinition }
  | { ok: false; code: string; message: string };

function parseStage(value: unknown, baseId: string): ParseResult {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return { ok: false, code: "invalid_payload", message: "Each stage must be an object." };
  }

  const record = value as Record<string, unknown>;
  const id = record.id;
  const label = record.label;
  const sortOrder = record.sortOrder;
  const isActive = record.isActive;
  const category = record.category;

  if (typeof id !== "string" || !STAGE_ID_PATTERN.test(id) || id === UNKNOWN_STAGE_ID) {
    return { ok: false, code: "invalid_stage_id", message: "A stage has an invalid or unstable id." };
  }
  if (record.baseId !== baseId) {
    return { ok: false, code: "invalid_stage_base", message: "Stage base does not match the request." };
  }
  if (typeof label !== "string" || !label.trim() || label.length > 120) {
    return { ok: false, code: "invalid_stage_label", message: "A stage needs a non-empty label." };
  }
  if (typeof sortOrder !== "number" || !Number.isInteger(sortOrder) || sortOrder < 0) {
    return { ok: false, code: "invalid_sort_order", message: "A stage has an invalid sort order." };
  }
  if (typeof isActive !== "boolean") {
    return { ok: false, code: "invalid_stage_state", message: "A stage needs an active flag." };
  }
  if (category !== undefined && (typeof category !== "string" || !CATEGORIES.has(category))) {
    return { ok: false, code: "invalid_stage_category", message: "A stage has an invalid category." };
  }

  return {
    ok: true,
    stage: {
      id,
      baseId,
      label: label.trim(),
      sortOrder,
      isActive,
      ...(category === undefined ? {} : { category: category as PipelineStageCategory }),
    },
  };
}

export async function GET(request: NextRequest): Promise<NextResponse> {
  const auth = await readServerPrincipal();
  if (!auth.ok) return auth.response;

  const baseId = request.nextUrl.searchParams.get("baseId");
  if (!isCandidateBaseId(baseId)) {
    return apiError("invalid_base", "A valid baseId is required.", 400);
  }

  const accessible = await resolveAccessibleBaseIds(auth.principal);
  const denied = assertBaseAccess(baseId, accessible);
  if (denied) return denied;

  const includeInactive = wantsInactive(request.nextUrl.searchParams.get("includeInactive"));
  const stages = (await listPersistedPipelineStages(baseId)).filter(
    (stage) => includeInactive || stage.isActive
  );

  return NextResponse.json({ stages });
}

interface PutBody {
  baseId?: unknown;
  stages?: unknown;
  seedOnlyIfEmpty?: unknown;
}

export async function PUT(request: NextRequest): Promise<NextResponse> {
  const auth = await requireApiPermission("manage_pipeline_stages");
  if (!auth.ok) return auth.response;

  let body: PutBody;
  try {
    body = (await request.json()) as PutBody;
  } catch {
    return apiError("invalid_request", "Invalid request body.", 400);
  }

  if (!isCandidateBaseId(body.baseId) || !Array.isArray(body.stages)) {
    return apiError("invalid_payload", "baseId and stages are required.", 400);
  }
  if (body.stages.length > 200) {
    return apiError("payload_too_large", "Too many stages.", 413);
  }

  const baseId = body.baseId;
  const accessible = await resolveAccessibleBaseIds(auth.principal);
  const denied = assertBaseAccess(baseId, accessible);
  if (denied) return denied;

  const parsed = body.stages.map((value) => parseStage(value, baseId));
  const firstFailure = parsed.find((result) => !result.ok);
  if (firstFailure && !firstFailure.ok) {
    return apiError(firstFailure.code, firstFailure.message, 400);
  }

  const validStages: PipelineStageDefinition[] = [];
  for (const result of parsed) {
    if (!result.ok) {
      return apiError("invalid_payload", "Invalid stage payload.", 400);
    }
    validStages.push(result.stage);
  }

  const ids = new Set<string>();
  for (const stage of validStages) {
    if (ids.has(stage.id)) {
      return apiError("duplicate_stage_id", `Duplicate stage id: ${stage.id}`, 400);
    }
    ids.add(stage.id);
  }

  const existing = await listPersistedPipelineStages(baseId);
  if (body.seedOnlyIfEmpty === true && existing.length > 0) {
    // Never overwrite a configured catalog with bootstrap defaults.
    return NextResponse.json({ ok: true, stages: existing });
  }

  if (body.seedOnlyIfEmpty !== true) {
    const removed = existing.find((stage) => !ids.has(stage.id));
    if (removed) {
      return apiError(
        "missing_persisted_stage",
        "Deactivate stages instead of omitting them from the list.",
        400
      );
    }
  }

  const ordered = validStages.map((stage, index) => ({ ...stage, sortOrder: index }));
  await upsertPersistedPipelineStages(ordered);

  return NextResponse.json({ ok: true, stages: await listPersistedPipelineStages(baseId) });
}
