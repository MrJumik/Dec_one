import type { CandidateStage } from "@/features/candidates/types/candidate.types";

export type PipelineView = "board" | "list";

export interface PipelineFiltersState {
  search: string;
  position: string;
  recruiter: string;
  risk: string;
  stage: string;
  duplicatesOnly: boolean;
}

export const DEFAULT_PIPELINE_FILTERS: PipelineFiltersState = {
  search: "",
  position: "all",
  recruiter: "all",
  risk: "all",
  stage: "all",
  duplicatesOnly: false,
};

export interface PipelineStageConfig {
  id: CandidateStage;
  label: string;
  accentClass: string;
  dotClass: string;
}

export interface PipelineStats {
  total: number;
  inProgress: number;
  offers: number;
  hired: number;
}
