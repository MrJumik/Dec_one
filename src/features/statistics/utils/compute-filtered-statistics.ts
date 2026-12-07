import type { Candidate, CandidateStage } from "@/features/candidates/types/candidate.types";
import { getCachedCandidates } from "@/features/candidates/services/candidate.service";
import { STAGE_STYLES } from "@/features/candidates/constants/stage-display";
import type { Position } from "@/features/positions/types/position.types";
import { usePositionsStore } from "@/features/positions/stores/positions.store";
import type {
  FilteredStatisticsMetrics,
  StatisticsFiltersState,
} from "@/features/statistics/types/statistics.types";
import {
  isDateInStatisticsRange,
  resolveStatisticsDateRange,
} from "@/features/statistics/utils/statistics-date-range";

const STAGE_ORDER: CandidateStage[] = [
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

function getDepartmentForCandidate(candidate: Candidate, positions: Position[]): string | null {
  const position = positions.find((item) => item.name === candidate.position);
  return position?.department ?? null;
}

function filterCandidates(
  candidates: Candidate[],
  filters: StatisticsFiltersState,
  positions: Position[]
): Candidate[] {
  const range = resolveStatisticsDateRange(
    filters.datePreset,
    filters.customFrom,
    filters.customTo
  );

  return candidates.filter((candidate) => {
    if (filters.recruiter !== "all" && candidate.recruiter !== filters.recruiter) {
      return false;
    }

    if (filters.position !== "all" && candidate.position !== filters.position) {
      return false;
    }

    if (filters.department !== "all") {
      const department = getDepartmentForCandidate(candidate, positions);
      if (department !== filters.department) {
        return false;
      }
    }

    return isDateInStatisticsRange(candidate.createdAt, range);
  });
}

function countByStage(candidates: Candidate[]): Record<CandidateStage, number> {
  return candidates.reduce(
    (counts, candidate) => {
      counts[candidate.stage] += 1;
      return counts;
    },
    {
      created: 0,
      applied: 0,
      interview: 0,
      hm_interview: 0,
      security_check: 0,
      offer: 0,
      onboarding: 0,
      hired: 0,
      rejected: 0,
    } satisfies Record<CandidateStage, number>
  );
}

function computeAverageTimeToHire(candidates: Candidate[]): number | null {
  const hired = candidates.filter((candidate) => candidate.stage === "hired");
  if (hired.length === 0) {
    return null;
  }

  const totalDays = hired.reduce((sum, candidate) => {
    const created = new Date(candidate.createdAt).getTime();
    const now = Date.now();
    return sum + Math.max(0, Math.round((now - created) / (1000 * 60 * 60 * 24)));
  }, 0);

  return Math.round(totalDays / hired.length);
}

export function computeFilteredStatistics(
  filters: StatisticsFiltersState,
  data: { candidates?: Candidate[]; positions?: Position[] } = {}
): FilteredStatisticsMetrics {
  const candidates = data.candidates ?? getCachedCandidates();
  const positions = data.positions ?? usePositionsStore.getState().positions;
  const scoped = filterCandidates(candidates, filters, positions);
  const stageCounts = countByStage(scoped);
  const total = scoped.length || 1;

  const securityPassed = scoped.filter(
    (candidate) =>
      candidate.automation.securityCheck.status === "approved" ||
      ["offer", "hired"].includes(candidate.stage)
  ).length;

  const funnelStages = STAGE_ORDER.map((stageId) => {
    const count = stageCounts[stageId];
    return {
      id: stageId,
      label: stageId,
      count,
      percentage: Math.round((count / total) * 100),
      color: STAGE_STYLES[stageId].className,
    };
  });

  return {
    candidatesAdded: scoped.length,
    interviews: stageCounts.interview,
    securityPassed,
    offers: stageCounts.offer,
    hired: stageCounts.hired,
    rejected: stageCounts.rejected,
    timeToHireDays: computeAverageTimeToHire(scoped),
    pipelineConversion: scoped.length
      ? Math.round((stageCounts.hired / scoped.length) * 100)
      : 0,
    activeCandidates: scoped.filter(
      (candidate) => !["hired", "rejected"].includes(candidate.stage)
    ).length,
    funnelStages,
  };
}

export function buildStatisticsExportRows(
  metrics: FilteredStatisticsMetrics,
  filters: StatisticsFiltersState
): Array<{ metric: string; value: string }> {
  return [
    { metric: "Recruiter Filter", value: filters.recruiter },
    { metric: "Department Filter", value: filters.department },
    { metric: "Position Filter", value: filters.position },
    { metric: "Date Preset", value: filters.datePreset },
    { metric: "Candidates Added", value: String(metrics.candidatesAdded) },
    { metric: "Interviews", value: String(metrics.interviews) },
    { metric: "Security Passed", value: String(metrics.securityPassed) },
    { metric: "Offers", value: String(metrics.offers) },
    { metric: "Hired", value: String(metrics.hired) },
    { metric: "Rejected", value: String(metrics.rejected) },
    {
      metric: "Time To Hire (days)",
      value: metrics.timeToHireDays === null ? "N/A" : String(metrics.timeToHireDays),
    },
    { metric: "Pipeline Conversion %", value: String(metrics.pipelineConversion) },
  ];
}
