import type { CandidateBaseId } from "@/features/candidates/constants/candidate-bases";

export type PositionStatus = "draft" | "active" | "paused" | "closed";

export type PositionPriority = "critical" | "high" | "medium" | "low";

export interface Department {
  id: string;
  name: string;
  description: string;
}

export interface HiringManager {
  id: string;
  fullName: string;
  email: string;
  department: string;
}

export interface Position {
  id: string;
  name: string;
  department: string;
  priority: PositionPriority;
  status: PositionStatus;
  salaryFrom: number;
  salaryTo: number;
  currency: string;
  hiringGoal: number;
  currentHired: number;
  recruiter: string;
  hiringManager: string;
  deadline: string;
  description: string;
  requirements: string;
  notes?: string;
  /** Tags used to match this vacancy against candidate keywords. */
  keywords?: string[];
  /** Bases this vacancy is visible in. Omitted means unrestricted for legacy records. */
  baseIds?: CandidateBaseId[];
  /** Recruiter names allowed to work on the vacancy. Empty means unrestricted. */
  allowedRecruiterIds?: string[];
  /** Analytics lifecycle dates. Legacy vacancies may omit them. */
  departmentId?: string;
  ownerUserId?: string;
  hiringManagerUserId?: string;
  createdAt?: string;
  updatedAt?: string;
  openedAt?: string;
  closedAt?: string;
  filledAt?: string;
}

export interface CreatePositionInput {
  name: string;
  department: string;
  priority: PositionPriority;
  status: PositionStatus;
  salaryFrom: number;
  salaryTo: number;
  currency: string;
  hiringGoal: number;
  recruiter: string;
  hiringManager: string;
  deadline: string;
  description: string;
  requirements: string;
  notes?: string;
  keywords?: string[];
  baseIds?: CandidateBaseId[];
  allowedRecruiterIds?: string[];
  departmentId?: string;
  ownerUserId?: string;
  hiringManagerUserId?: string;
  openedAt?: string;
  closedAt?: string;
  filledAt?: string;
}

export interface CreateDepartmentInput {
  name: string;
  description: string;
}

export interface CreateHiringManagerInput {
  fullName: string;
  email: string;
  department: string;
}

export type { Recruiter, RecruiterRole, CreateRecruiterInput, EntityResult } from "./entity.types";
