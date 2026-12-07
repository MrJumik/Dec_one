import type { Role } from "@/features/auth/types/auth.types";

export type ApplicationStatus =
  | "new"
  | "assigned"
  | "under_review"
  | "approved"
  | "rejected"
  | "needs_info"
  | "archived"
  | "duplicate";

export type ApplicationSource =
  | "google_forms"
  | "google_sheets"
  | "csv"
  | "excel"
  | "manual"
  | "work_ua"
  | "robota_ua"
  | "linkedin"
  | "referral";

export type ApplicationActivityType =
  | "imported"
  | "assigned"
  | "reassigned";

export interface ApplicationOwner {
  id: string;
  name: string;
  initials: string;
  avatarColor?: string;
  role?: Role;
}

export interface ApplicationActivityEvent {
  id: string;
  type: ApplicationActivityType;
  messageKey: string;
  messageParams?: Record<string, string>;
  timestamp: string;
  actorName?: string;
}

export interface QuestionnaireAnswer {
  id: string;
  questionKey: string;
  answer: string;
}

export interface Application {
  id: string;
  candidateName: string;
  candidateEmail: string;
  candidatePhone: string;
  positionTitle: string;
  department: string;
  submittedAt: string;
  status: ApplicationStatus;
  source: ApplicationSource;
  owner: ApplicationOwner | null;
  assignedAt: string | null;
  questionnaireAnswers: QuestionnaireAnswer[];
  activity: ApplicationActivityEvent[];
  isNew: boolean;
  candidateId: string | null;
  importedAt: string;
}

export type RecruiterDecisionAction =
  | "approve"
  | "reject"
  | "need_more_info"
  | "assign_recruiter";
