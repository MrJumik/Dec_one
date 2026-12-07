import { DEFAULT_CANDIDATE_BASE_ID } from "@/features/candidates/constants/candidate-bases";
import type { Candidate } from "@/features/candidates/types/candidate.types";
import { matchesCandidateSearch } from "@/features/candidates/utils/candidate-search";
import { createDefaultPipelineStages } from "@/features/pipeline/constants/pipeline-stages";
import type {
  PipelineFiltersState,
  PipelineStats,
} from "@/features/pipeline/types/pipeline.types";
import {
  UNKNOWN_STAGE_ID,
  type PipelineStageDefinition,
} from "@/features/pipeline/types/pipeline-stage.types";
import { filterDuplicateCandidates } from "@/lib/duplicate-detection/duplicate-index";
import { formatDistanceToNow, parseISO } from "date-fns";

export function filterPipelineCandidates(
  candidates: Candidate[],
  filters: PipelineFiltersState
): Candidate[] {
  const query = filters.search.trim();
  const result = filterDuplicateCandidates(candidates, filters.duplicatesOnly);

  return result.filter((candidate) => {
    if (query && !matchesCandidateSearch(candidate, query)) {
      return false;
    }

    if (filters.position !== "all" && candidate.position !== filters.position) {
      return false;
    }

    if (filters.recruiter !== "all" && candidate.recruiter !== filters.recruiter) {
      return false;
    }

    if (filters.risk !== "all" && candidate.risk !== filters.risk) {
      return false;
    }

    if (filters.stage !== "all" && candidate.stage !== filters.stage) {
      return false;
    }

    return true;
  });
}

export function hasActivePipelineFilters(filters: PipelineFiltersState): boolean {
  return (
    filters.search.trim() !== "" ||
    filters.position !== "all" ||
    filters.recruiter !== "all" ||
    filters.risk !== "all" ||
    filters.stage !== "all" ||
    filters.duplicatesOnly
  );
}

/**
 * Counts by configured stage category. When definitions are unavailable the
 * built-in ids are used so the summary still works before the first fetch.
 */
export function computePipelineStats(
  candidates: Candidate[],
  stages?: readonly PipelineStageDefinition[]
): PipelineStats {
  const legacyCategory: Record<string, NonNullable<PipelineStageDefinition["category"]>> = {
    created: "created",
    applied: "active",
    interview: "active",
    security_check: "active",
    offer: "offer",
    hired: "hired",
    rejected: "rejected",
  };

  const categoryOf = (stage: string) =>
    stages?.find((definition) => definition.id === stage)?.category ?? legacyCategory[stage];

  return {
    total: candidates.length,
    inProgress: candidates.filter((c) => categoryOf(c.stage) === "active").length,
    offers: candidates.filter((c) => categoryOf(c.stage) === "offer").length,
    hired: candidates.filter((c) => categoryOf(c.stage) === "hired").length,
  };
}

export function getLastActivityLabel(candidate: Candidate): string {
  if (candidate.timeline.length === 0) {
    return formatDistanceToNow(parseISO(candidate.createdAt), { addSuffix: true });
  }

  const latest = [...candidate.timeline].sort(
    (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
  )[0];

  return formatDistanceToNow(parseISO(latest.date), { addSuffix: true });
}

/**
 * Initializes every configured stage and buckets candidates on archived or
 * unknown stages into a synthetic column so no candidate disappears.
 */
export function groupCandidatesByStage(
  candidates: Candidate[],
  stages?: readonly PipelineStageDefinition[]
): Record<string, Candidate[]> {
  const catalog =
    stages && stages.length > 0
      ? stages
      : createDefaultPipelineStages(candidates[0]?.base ?? DEFAULT_CANDIDATE_BASE_ID);

  const groups: Record<string, Candidate[]> = {};
  for (const stage of catalog) {
    if (stage.id !== UNKNOWN_STAGE_ID) groups[stage.id] = [];
  }

  for (const candidate of candidates) {
    const stageId = groups[candidate.stage] ? candidate.stage : UNKNOWN_STAGE_ID;
    if (!groups[stageId]) groups[stageId] = [];
    groups[stageId].push(candidate);
  }

  return groups;
}
