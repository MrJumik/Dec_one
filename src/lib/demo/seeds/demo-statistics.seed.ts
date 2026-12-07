import type {
  RecruiterWorkloadItem,
  TeamPerformanceMetric,
} from "@/features/dashboard/types/dashboard.types";
import { getCachedCandidates } from "@/features/candidates/services/candidate.service";
import { computeWorkflowStatistics } from "@/features/workflow/utils/compute-workflow-statistics";

export function buildDemoRecruiterWorkload(): RecruiterWorkloadItem[] {
  return computeWorkflowStatistics().recruiterWorkload;
}

export function buildDemoTeamPerformanceMetrics(): TeamPerformanceMetric[] {
  return computeWorkflowStatistics().teamPerformance;
}

export function countDemoCandidatesByVacancy(vacancyTitle: string): number {
  return getCachedCandidates().filter((candidate) => candidate.position === vacancyTitle).length;
}

export function getDemoDashboardStats() {
  const stats = computeWorkflowStatistics();
  return {
    applicationsThisWeek: stats.applicationsNew,
    pipeline: stats.activeCandidates,
    interviews: stats.pipelineByStage.interview,
    offers: stats.pipelineByStage.offer,
    hired: stats.hiredCandidates,
    rejected: stats.rejectedCandidates,
    totalApplications: stats.applicationsTotal,
    totalCandidates: stats.totalCandidates,
  };
}

/** @deprecated Prefer computeWorkflowStatistics().recruiterWorkload at render time */
export const DEMO_RECRUITER_WORKLOAD = buildDemoRecruiterWorkload();

/** @deprecated Prefer computeWorkflowStatistics().teamPerformance at render time */
export const DEMO_TEAM_PERFORMANCE = buildDemoTeamPerformanceMetrics();
