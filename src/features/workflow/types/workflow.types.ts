import type { CandidateStage } from "@/features/candidates/types/candidate.types";
import type {
  HiringProgressVacancy,
  RecruiterWorkloadItem,
  TeamPerformanceMetric,
} from "@/features/dashboard/types/dashboard.types";

export interface WorkflowActor {
  userId: string;
  userName: string;
  userInitials: string;
  userAvatarColor: string;
}

export interface WorkflowStatistics {
  totalCandidates: number;
  activeCandidates: number;
  hiredCandidates: number;
  rejectedCandidates: number;
  newCandidates: number;
  newCandidatesThisWeek: number;
  hotCandidates: number;
  securityCheckQueue: number;
  openTasks: number;
  tasksDueToday: number;
  completedTasks: number;
  overdueTasks: number;
  openVacancies: number;
  activeVacancies: number;
  closedVacancies: number;
  totalHiringGoal: number;
  totalHired: number;
  hiresThisMonth: number;
  applicationsTotal: number;
  applicationsNew: number;
  applicationsAssigned: number;
  applicationsProcessed: number;
  pipelineByStage: Record<CandidateStage, number>;
  hiringProgress: HiringProgressVacancy[];
  recruiterWorkload: RecruiterWorkloadItem[];
  teamPerformance: TeamPerformanceMetric[];
}

export interface WorkflowState {
  revision: number;
  lastUpdatedAt: number;
}

export const ACTIVE_PIPELINE_STAGES: CandidateStage[] = [
  "created",
  "applied",
  "interview",
  "hm_interview",
  "security_check",
  "offer",
  "onboarding",
];

export const TERMINAL_PIPELINE_STAGES: CandidateStage[] = ["hired", "rejected"];
