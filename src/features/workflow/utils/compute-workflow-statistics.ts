import { isSameDay, isThisMonth, parseISO, startOfDay, subDays } from "date-fns";

import type { Application } from "@/features/applications/types/application.types";
import { applicationKeys } from "@/features/applications/constants/query-keys";
import { getCachedCandidates } from "@/features/candidates/services/candidate.service";
import type { Candidate, CandidateStage } from "@/features/candidates/types/candidate.types";
import type {
  HiringProgressVacancy,
  RecruiterWorkloadItem,
  TeamPerformanceMetric,
} from "@/features/dashboard/types/dashboard.types";
import type { Position } from "@/features/positions/types/position.types";
import { usePositionsStore } from "@/features/positions/stores/positions.store";
import { withDerivedHiredCount } from "@/features/positions/utils/position-helpers";
import { useTasksStore } from "@/features/tasks/stores/tasks.store";
import type { Task } from "@/features/tasks/types/task.types";
import { isOverdueTask } from "@/features/tasks/utils/task-filters";
import { useUsersStore } from "@/features/users/stores/users.store";
import type { WorkflowStatistics } from "@/features/workflow/types/workflow.types";
import { ACTIVE_PIPELINE_STAGES } from "@/features/workflow/types/workflow.types";
import { isPresentationMode } from "@/lib/demo/config";
import { getDemoApplications } from "@/lib/demo/demo-applications.store";
import { getQueryClient } from "@/lib/query/query-client";

const EMPTY_STAGE_COUNTS: Record<CandidateStage, number> = {
  created: 0,
  applied: 0,
  interview: 0,
  hm_interview: 0,
  security_check: 0,
  offer: 0,
  onboarding: 0,
  hired: 0,
  rejected: 0,
};

const PROCESSED_APPLICATION_STATUSES = new Set([
  "approved",
  "rejected",
  "archived",
  "under_review",
  "needs_info",
  "duplicate",
]);

function getApplicationsForStatistics(): Application[] {
  const cached =
    getQueryClient().getQueryData<Application[]>(applicationKeys.list()) ?? [];

  if (cached.length > 0) {
    return cached;
  }

  if (isPresentationMode()) {
    return getDemoApplications();
  }

  return [];
}

function countPipelineByStage(candidates: Candidate[]): Record<CandidateStage, number> {
  return candidates.reduce(
    (counts, candidate) => {
      counts[candidate.stage] += 1;
      return counts;
    },
    { ...EMPTY_STAGE_COUNTS }
  );
}

function isActiveCandidate(candidate: Candidate): boolean {
  return ACTIVE_PIPELINE_STAGES.includes(candidate.stage);
}

function isHotCandidate(candidate: Candidate): boolean {
  return (
    candidate.risk === "high" ||
    candidate.stage === "offer" ||
    (candidate.stage === "security_check" &&
      candidate.automation.securityCheck.status === "created")
  );
}

function isInSecurityQueue(candidate: Candidate): boolean {
  return (
    candidate.stage === "security_check" &&
    candidate.automation.securityCheck.status !== "approved"
  );
}

function buildHiringProgress(
  positions: ReturnType<typeof usePositionsStore.getState>["positions"]
): HiringProgressVacancy[] {
  return positions
    .filter((position) => position.status === "active")
    .map((position) => ({
      id: position.id,
      position: position.name,
      targetHires: position.hiringGoal,
      currentHires: position.currentHired,
    }));
}

function buildRecruiterWorkload(
  candidates: Candidate[],
  tasks: ReturnType<typeof useTasksStore.getState>["tasks"],
  applications: Application[]
): RecruiterWorkloadItem[] {
  const users = useUsersStore
    .getState()
    .users.filter((user) => user.status === "active" && user.role !== "admin");

  return users.map((user) => {
    const name = user.fullName;
    const activeCandidates = candidates.filter(
      (candidate) => candidate.recruiter === name && isActiveCandidate(candidate)
    ).length;
    const openTasks = tasks.filter(
      (task) => task.assignedRecruiter === name && task.status !== "done"
    ).length;
    const interviewsScheduled = candidates.filter(
      (candidate) => candidate.recruiter === name && candidate.stage === "interview"
    ).length;
    const assignedApplications = applications.filter(
      (application) => application.owner?.name === name
    ).length;

    return {
      id: user.id,
      name,
      initials: user.initials,
      activeCandidates,
      openTasks,
      interviewsToday: interviewsScheduled,
      avatarColor: user.avatarColor ?? "bg-info",
      assignedApplications,
    };
  });
}

function buildTeamPerformanceMetrics(
  candidates: Candidate[],
  applications: Application[],
  pipelineByStage: Record<CandidateStage, number>,
  positions: Position[]
): TeamPerformanceMetric[] {
  const weekAgo = subDays(new Date(), 7);
  const applicationsThisWeek = applications.filter(
    (application) => new Date(application.submittedAt) >= weekAgo
  ).length;
  const pipelineCount = candidates.filter((candidate) =>
    ACTIVE_PIPELINE_STAGES.includes(candidate.stage)
  ).length;
  const activeVacancies = positions.filter((position) => position.status === "active").length;

  return [
    {
      id: "applications-week",
      label: "Applications this week",
      value: String(applicationsThisWeek),
      change: `${applications.length} total`,
      direction: applicationsThisWeek > 0 ? "up" : "neutral",
    },
    {
      id: "pipeline",
      label: "Candidates in pipeline",
      value: String(pipelineCount),
      change: `${activeVacancies} active vacancies`,
      direction: "neutral",
    },
    {
      id: "interviews",
      label: "Interviews scheduled",
      value: String(pipelineByStage.interview),
      change: `${pipelineByStage.applied} in applied`,
      direction: pipelineByStage.interview > 0 ? "up" : "neutral",
    },
    {
      id: "offers",
      label: "Offers sent",
      value: String(pipelineByStage.offer),
      change: `${pipelineByStage.hired} hired`,
      direction: pipelineByStage.offer > 0 ? "up" : "neutral",
    },
    {
      id: "hired",
      label: "Hired",
      value: String(pipelineByStage.hired),
      change: "All time",
      direction: pipelineByStage.hired > 0 ? "up" : "neutral",
    },
    {
      id: "rejected",
      label: "Rejected",
      value: String(pipelineByStage.rejected),
      change: "Closed candidates",
      direction: "neutral",
    },
  ];
}

export interface WorkflowStatisticsData {
  candidates?: Candidate[];
  positions?: Position[];
  tasks?: Task[];
  applications?: Application[];
}

export function computeWorkflowStatistics(data: WorkflowStatisticsData = {}): WorkflowStatistics {
  const candidates = data.candidates ?? getCachedCandidates();
  const positions = data.positions ?? usePositionsStore.getState().positions;
  const hiringPositions = positions.map((position) =>
    withDerivedHiredCount(position, candidates)
  );
  const tasks = data.tasks ?? useTasksStore.getState().tasks;
  const applications = data.applications ?? getApplicationsForStatistics();
  const weekAgo = subDays(new Date(), 7);
  const today = startOfDay(new Date());

  const pipelineByStage = countPipelineByStage(candidates);
  const activeCandidates = candidates.filter(isActiveCandidate).length;
  const hiredCandidates = pipelineByStage.hired;
  const rejectedCandidates = pipelineByStage.rejected;
  const newCandidates = candidates.filter((candidate) => candidate.poolStatus === "new").length;
  const newCandidatesThisWeek = candidates.filter(
    (candidate) => new Date(candidate.createdAt) >= weekAgo
  ).length;
  const hotCandidates = candidates.filter(isHotCandidate).length;
  const securityCheckQueue = candidates.filter(isInSecurityQueue).length;

  const openTasks = tasks.filter((task) => task.status !== "done").length;
  const completedTasks = tasks.filter((task) => task.status === "done").length;
  const overdueTasks = tasks.filter((task) => isOverdueTask(task)).length;
  const tasksDueToday = tasks.filter(
    (task) =>
      task.status !== "done" &&
      isSameDay(startOfDay(parseISO(`${task.deadline}T00:00:00`)), today)
  ).length;

  const activeVacancies = hiringPositions.filter((position) => position.status === "active");
  const closedVacancies = positions.filter((position) => position.status === "closed");
  const openVacancies = positions.filter(
    (position) => position.status === "active" || position.status === "paused"
  );

  const hiresThisMonth = candidates.filter(
    (candidate) =>
      candidate.stage === "hired" && isThisMonth(new Date(candidate.createdAt))
  ).length;

  const applicationsNew = applications.filter(
    (application) =>
      application.isNew ||
      application.status === "new" ||
      (!application.owner && application.status !== "archived")
  ).length;
  const applicationsAssigned = applications.filter((application) =>
    Boolean(application.owner)
  ).length;
  const applicationsProcessed = applications.filter((application) =>
    PROCESSED_APPLICATION_STATUSES.has(application.status)
  ).length;

  const recruiterWorkload = buildRecruiterWorkload(candidates, tasks, applications);
  const teamPerformance = buildTeamPerformanceMetrics(
    candidates,
    applications,
    pipelineByStage,
    positions
  );

  return {
    totalCandidates: candidates.length,
    activeCandidates,
    hiredCandidates,
    rejectedCandidates,
    newCandidates,
    newCandidatesThisWeek,
    hotCandidates,
    securityCheckQueue,
    openTasks,
    tasksDueToday,
    completedTasks,
    overdueTasks,
    openVacancies: openVacancies.length,
    activeVacancies: activeVacancies.length,
    closedVacancies: closedVacancies.length,
    totalHiringGoal: activeVacancies.reduce((sum, position) => sum + position.hiringGoal, 0),
    totalHired: activeVacancies.reduce((sum, position) => sum + position.currentHired, 0),
    hiresThisMonth,
    applicationsTotal: applications.length,
    applicationsNew,
    applicationsAssigned,
    applicationsProcessed,
    pipelineByStage,
    hiringProgress: buildHiringProgress(hiringPositions),
    recruiterWorkload,
    teamPerformance,
  };
}
