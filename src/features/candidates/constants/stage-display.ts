import type { CandidateStage } from "@/features/candidates/types/candidate.types";

export const STAGE_STYLES: Record<CandidateStage, { className: string; dotClass: string }> = {
  created: {
    className: "border-muted-foreground/40 bg-muted/20 text-muted-foreground",
    dotClass: "bg-muted-foreground",
  },
  applied: {
    className: "border-info/40 bg-info/10 text-info",
    dotClass: "bg-info",
  },
  interview: {
    className: "border-[#a855f7]/40 bg-[#a855f7]/10 text-[#c084fc]",
    dotClass: "bg-[#a855f7]",
  },
  hm_interview: {
    className: "border-[#06b6d4]/40 bg-[#06b6d4]/10 text-[#22d3ee]",
    dotClass: "bg-[#06b6d4]",
  },
  security_check: {
    className: "border-warning/40 bg-warning/10 text-warning",
    dotClass: "bg-warning",
  },
  offer: {
    className: "border-primary/40 bg-primary/10 text-primary",
    dotClass: "bg-primary",
  },
  onboarding: {
    className: "border-[#14b8a6]/40 bg-[#14b8a6]/10 text-[#2dd4bf]",
    dotClass: "bg-[#14b8a6]",
  },
  hired: {
    className: "border-success/40 bg-success/10 text-success",
    dotClass: "bg-success",
  },
  rejected: {
    className: "border-destructive/40 bg-destructive/10 text-destructive",
    dotClass: "bg-destructive",
  },
};

/** Fallback labels for persisted timeline event descriptions. */
export const STAGE_DISPLAY: Record<CandidateStage, string> = {
  created: "Found",
  applied: "Shortlisted",
  interview: "Interview",
  hm_interview: "HM Interview",
  security_check: "Security Check",
  offer: "Job Offer",
  onboarding: "Onboarding",
  hired: "Hired",
  rejected: "Rejected",
};

/** Neutral styling for historical/custom stage ids outside the built-in set. */
export const UNKNOWN_STAGE_STYLE = {
  className: "border-border bg-muted/20 text-muted-foreground",
  dotClass: "bg-muted-foreground",
};

export function getStageStyle(stage: string): { className: string; dotClass: string } {
  return STAGE_STYLES[stage as CandidateStage] ?? UNKNOWN_STAGE_STYLE;
}

export const stageConfig = Object.fromEntries(
  Object.entries(STAGE_STYLES).map(([stage, styles]) => [
    stage,
    { label: STAGE_DISPLAY[stage as CandidateStage], ...styles },
  ])
) as Record<CandidateStage, { label: string; className: string; dotClass: string }>;
