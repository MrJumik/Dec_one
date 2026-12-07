import type { CandidateStage } from "@/features/candidates/types/candidate.types";
import type { PipelineStageConfig } from "@/features/pipeline/types/pipeline.types";
import type {
  PipelineStageCategory,
  PipelineStageDefinition,
  PipelineStageVisual,
} from "@/features/pipeline/types/pipeline-stage.types";

export const PIPELINE_STAGES: CandidateStage[] = [
  "created",
  "applied",
  "interview",
  "hm_interview",
  "security_check",
  "offer",
  "onboarding",
  "hired",
  "rejected",
];

export const PIPELINE_STAGE_CONFIG: Record<CandidateStage, PipelineStageConfig> = {
  created: {
    id: "created",
    label: "Created",
    accentClass: "border-muted/40 bg-muted/20",
    dotClass: "bg-muted-foreground",
  },
  applied: {
    id: "applied",
    label: "Applied",
    accentClass: "border-info/30 bg-info/5",
    dotClass: "bg-info",
  },
  interview: {
    id: "interview",
    label: "Interview",
    accentClass: "border-[#a855f7]/30 bg-[#a855f7]/5",
    dotClass: "bg-[#a855f7]",
  },
  hm_interview: {
    id: "hm_interview",
    label: "HM Interview",
    accentClass: "border-[#06b6d4]/30 bg-[#06b6d4]/5",
    dotClass: "bg-[#06b6d4]",
  },
  security_check: {
    id: "security_check",
    label: "Security Check",
    accentClass: "border-warning/30 bg-warning/5",
    dotClass: "bg-warning",
  },
  offer: {
    id: "offer",
    label: "Job Offer",
    accentClass: "border-primary/30 bg-primary/5",
    dotClass: "bg-primary",
  },
  onboarding: {
    id: "onboarding",
    label: "Onboarding",
    accentClass: "border-[#14b8a6]/30 bg-[#14b8a6]/5",
    dotClass: "bg-[#14b8a6]",
  },
  hired: {
    id: "hired",
    label: "Hired",
    accentClass: "border-success/30 bg-success/5",
    dotClass: "bg-success",
  },
  rejected: {
    id: "rejected",
    label: "Rejected",
    accentClass: "border-destructive/30 bg-destructive/5",
    dotClass: "bg-destructive",
  },
};

export function getStageLabel(stage: CandidateStage): string {
  return PIPELINE_STAGE_CONFIG[stage].label;
}

const DEFAULT_STAGE_CATEGORY: Record<CandidateStage, PipelineStageCategory> = {
  created: "created",
  applied: "active",
  interview: "active",
  hm_interview: "active",
  security_check: "active",
  offer: "offer",
  onboarding: "offer",
  hired: "hired",
  rejected: "rejected",
};

/** Bootstrap catalog used only when a base has never been configured. */
export function createDefaultPipelineStages(baseId: string): PipelineStageDefinition[] {
  return PIPELINE_STAGES.map((id, index) => ({
    id,
    baseId,
    label: PIPELINE_STAGE_CONFIG[id].label,
    sortOrder: index,
    isActive: true,
    category: DEFAULT_STAGE_CATEGORY[id],
  }));
}

const CUSTOM_STAGE_VISUALS: Record<PipelineStageCategory, PipelineStageVisual> = {
  created: { accentClass: "border-muted/40 bg-muted/20", dotClass: "bg-muted-foreground" },
  active: { accentClass: "border-info/30 bg-info/5", dotClass: "bg-info" },
  offer: { accentClass: "border-primary/30 bg-primary/5", dotClass: "bg-primary" },
  hired: { accentClass: "border-success/30 bg-success/5", dotClass: "bg-success" },
  rejected: { accentClass: "border-destructive/30 bg-destructive/5", dotClass: "bg-destructive" },
  custom: { accentClass: "border-border bg-muted/10", dotClass: "bg-muted-foreground" },
};

/** Known ids keep their designed color; custom ids fall back by category. */
export function getStageVisual(
  stage: Pick<PipelineStageDefinition, "id" | "category">
): PipelineStageVisual {
  const known = PIPELINE_STAGE_CONFIG[stage.id as CandidateStage];
  if (known) {
    return { accentClass: known.accentClass, dotClass: known.dotClass };
  }

  return CUSTOM_STAGE_VISUALS[stage.category ?? "custom"];
}

/**
 * Uses the translated built-in label when a stage is still called by its
 * original name; renamed and custom stages keep their persisted label.
 */
export function resolveStageDisplayLabel(
  stage: Pick<PipelineStageDefinition, "id" | "label">,
  translate: (key: string) => string,
  hasTranslation: (key: string) => boolean
): string {
  const defaultLabel = PIPELINE_STAGE_CONFIG[stage.id as CandidateStage]?.label;
  if (defaultLabel && stage.label === defaultLabel && hasTranslation(stage.id)) {
    return translate(stage.id) || defaultLabel;
  }
  if (hasTranslation(stage.label)) {
    return translate(stage.label);
  }

  return stage.label;
}
