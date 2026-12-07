export const PIPELINE_STAGE_CATEGORIES = [
  "created",
  "active",
  "offer",
  "hired",
  "rejected",
  "custom",
] as const;

export type PipelineStageCategory = (typeof PIPELINE_STAGE_CATEGORIES)[number];

/**
 * Persisted, per-base pipeline stage definition. `id` is stable for the life
 * of the stage: renaming changes `label` only, so candidate history keeps
 * pointing at the same stage.
 */
export interface PipelineStageDefinition {
  id: string;
  baseId: string;
  label: string;
  sortOrder: number;
  isActive: boolean;
  category?: PipelineStageCategory;
}

/** Synthetic column used only for candidates on stages outside the catalog. */
export const UNKNOWN_STAGE_ID = "__unknown__";

export interface PipelineStageVisual {
  accentClass: string;
  dotClass: string;
}
