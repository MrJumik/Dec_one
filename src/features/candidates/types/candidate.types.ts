import type { CandidateAutomationState } from "@/features/candidates/types/automation.types";
import type { ActivityTimelineEvent } from "@/features/candidates/types/activity-timeline.types";
import type {
  CandidateImportMeta,
  CandidateOwner,
  CandidatePoolStatus,
} from "@/features/candidates/types/candidate-import.types";
import type { CandidateInteraction } from "@/features/candidates/types/candidate-interaction.types";

/**
 * Main recruiting stages. `rejected` is intentionally kept out of the
 * progression and is set only through the dedicated rejection flow.
 */
export type CandidateStage =
  | "created"
  | "applied"
  | "interview"
  | "hm_interview"
  | "security_check"
  | "offer"
  | "onboarding"
  | "hired"
  | "rejected";

export type CandidateRisk = "not_risky" | "moderate" | "high";

/** Analytics dimension filled by a recruiter after the interview. */
export type CandidateSeniority = "junior" | "middle" | "senior";

export type CandidateSource =
  | "work_ua"
  | "linkedin"
  | "djinni"
  | "referral"
  | "telegram"
  | "website"
  | "other";

export type CandidateDocumentType =
  | "cv"
  | "passport"
  | "tax_number"
  | "reserve_plus"
  | "military_id"
  | "certificate"
  | "other";

export type DocumentVerificationStatus = "pending" | "verified";

export type DocumentSlotStatus = "uploaded" | "missing" | "pending";

export interface CandidateDocument {
  id: string;
  type: CandidateDocumentType;
  label: string;
  fileName: string;
  mimeType: string;
  /** Inline data used by browser-only presentation mode. */
  fileDataUrl?: string;
  /** Server file endpoint used by the local SQLite driver. */
  filePath?: string;
  uploadedAt: string;
  uploadedBy: string;
  notes?: string;
  verificationStatus?: DocumentVerificationStatus;
}

export interface UploadCandidateDocumentInput {
  type: CandidateDocumentType;
  file: File;
  notes?: string;
  uploadedBy: string;
  verificationStatus?: DocumentVerificationStatus;
}

export interface ReplaceCandidateDocumentInput {
  documentId: string;
  file: File;
  notes?: string;
  uploadedBy: string;
}

export interface CandidateTimelineEvent {
  id: string;
  title: string;
  description: string;
  date: string;
}

export type CandidateNameSource = "auto" | "manual";

export interface Candidate {
  id: string;
  /** Stable logical base slug. One physical candidate store, many logical bases. */
  base: string;
  fullName: string;
  /** Official KMU No. 55 transliteration of `fullName`, or a manual override. */
  fullNameEn: string;
  fullNameEnSource: CandidateNameSource;
  initials: string;
  age: number;
  phone: string;
  email: string;
  position: string;
  recruiter: string;
  stage: CandidateStage;
  risk: CandidateRisk;
  riskReason: string;
  riskReasons: string[];
  city: string;
  district: string;
  availableFrom: string;
  notes?: string;
  source?: CandidateSource;
  /** Stable catalog key; `source` is kept for backwards compatibility. */
  sourceId?: string;
  /** Manual/custom source label when the catalog does not contain an option. */
  sourceLabel?: string;
  seniority?: CandidateSeniority | null;
  referralId?: string;
  referralEmployeeName?: string;
  referralDepartment?: string;
  referralNotes?: string;
  experience: string;
  /** Structured, case-insensitively searchable candidate tags. */
  keywords: string[];
  fieldValues?: Record<string, string | number | boolean | string[] | null>;
  documents: CandidateDocument[];
  timeline: CandidateTimelineEvent[];
  activityTimeline: ActivityTimelineEvent[];
  /** Persistent interaction log with actor, timestamp, action and context. */
  interactions: CandidateInteraction[];
  automation: CandidateAutomationState;
  createdAt: string;
  avatarColor: string;
  /** Downloaded source photo stored on the candidate, preferred for rendering. */
  avatarDataUrl?: string;
  /** Safe http(s) photo URL imported from the source profile, when available. */
  avatarUrl?: string;
  /** Set when this profile was intentionally created as a duplicate. */
  duplicateOfCandidateId?: string;
  /** Parsed import metadata for Google Sheets / Forms candidates. */
  importMeta?: CandidateImportMeta;
  questionnaire?: Record<string, string>;
  poolStatus?: CandidatePoolStatus;
  owner?: CandidateOwner | null;
  /** Lifecycle analytics dimensions. All timestamps are ISO strings. */
  vacancyId?: string;
  departmentId?: string;
  rejectionReasonId?: string;
  rejectionReasonLabel?: string;
  firstContactAt?: string;
  offerSentAt?: string;
  offerAcceptedAt?: string;
  hiredAt?: string;
  updatedAt?: string;
  importedAt?: string;
  createdFrom?: string;
  birthDate?: string;
  resumeUrl?: string;
  /** Exact source page the candidate was imported from (e.g. a LinkedIn profile). */
  profileUrl?: string;
}

export interface CandidateFiltersState {
  search: string;
  keywords: string;
  position: string;
  stage: string;
  risk: string;
  recruiter: string;
  source: string;
  duplicatesOnly: boolean;
  /** Inclusive lower bound in `yyyy-MM-dd` format. */
  dateFrom: string;
  /** Inclusive upper bound in `yyyy-MM-dd` format. */
  dateTo: string;
}

export const DEFAULT_CANDIDATE_FILTERS: CandidateFiltersState = {
  search: "",
  keywords: "",
  position: "all",
  stage: "all",
  risk: "all",
  recruiter: "all",
  source: "all",
  duplicatesOnly: false,
  dateFrom: "",
  dateTo: "",
};

export interface CreateCandidateInput {
  fullName: string;
  age: number;
  phone: string;
  email: string;
  position: string;
  recruiter: string;
  base: string;
  stage: CandidateStage;
  risk: CandidateRisk;
  city: string;
  district: string;
  keywords: string[];
  notes?: string;
  resume?: CandidateDocument;
}

export const PROGRESS_STAGES: CandidateStage[] = [
  "created",
  "applied",
  "interview",
  "hm_interview",
  "security_check",
  "offer",
  "onboarding",
  "hired",
];
