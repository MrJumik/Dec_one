import type {
  PipelineStageDefinition,
} from "@/features/pipeline/types/pipeline-stage.types";
import { listLocalEntityRecords, upsertLocalEntities } from "@/lib/local-db/app-state-db";

function isStage(value: unknown): value is PipelineStageDefinition {
  if (!value || typeof value !== "object") return false;
  const stage = value as Partial<PipelineStageDefinition>;
  return (
    typeof stage.id === "string" &&
    typeof stage.baseId === "string" &&
    typeof stage.label === "string" &&
    typeof stage.sortOrder === "number" &&
    typeof stage.isActive === "boolean"
  );
}

function byOrder(left: PipelineStageDefinition, right: PipelineStageDefinition): number {
  return left.sortOrder - right.sortOrder || left.id.localeCompare(right.id);
}

/**
 * Returns persisted stages for one base. Never synthesizes or deletes rows.
 *
 * Older builds namespaced stage rows by a legacy base slug while storing the
 * current slug inside the payload (`mass_hiring:*` with `baseId: "mass"`).
 * Both the legacy and canonical rows then matched the same base and appeared
 * twice in the board, which also broke drag-and-drop because ids were repeated.
 * The canonical key wins; legacy rows stay untouched in storage for rollback.
 */
export async function listPersistedPipelineStages(
  baseId: string
): Promise<PipelineStageDefinition[]> {
  const records = await listLocalEntityRecords<PipelineStageDefinition>("pipelineStages");
  const canonicalPrefix = `${baseId}:`;
  const selected = new Map<
    string,
    { stage: PipelineStageDefinition; entityId: string; canonical: boolean }
  >();

  for (const record of records) {
    const stage = record.value;
    if (!isStage(stage) || stage.baseId !== baseId) continue;

    const canonical = record.entityId.startsWith(canonicalPrefix);
    const previous = selected.get(stage.id);
    if (
      !previous ||
      (canonical && !previous.canonical) ||
      (canonical === previous.canonical && record.entityId < previous.entityId)
    ) {
      selected.set(stage.id, { stage: { ...stage }, entityId: record.entityId, canonical });
    }
  }

  return [...selected.values()]
    .map((entry) => entry.stage)
    .sort(byOrder);
}

/** Upserts by stable `(baseId, id)`; omitted rows are left untouched. */
export async function upsertPersistedPipelineStages(
  stages: readonly PipelineStageDefinition[]
): Promise<{ inserted: number; updated: number }> {
  return upsertLocalEntities(
    "pipelineStages",
    stages.map((stage) => ({ ...stage }))
  );
}
