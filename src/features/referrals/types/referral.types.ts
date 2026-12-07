export type ReferralStatus =
  | "new"
  | "contacted"
  | "waiting"
  | "converted"
  | "duplicate"
  | "rejected";

export type ReferralTimelineEventType =
  | "recommendation_created"
  | "duplicate_detected"
  | "recommendation_converted"
  | "status_changed"
  | "archived";

export type ReferralImportSource =
  | "manual"
  | "google_forms"
  | "google_sheets"
  | "make"
  | "webhook";

export interface ReferralTimelineEvent {
  id: string;
  type: ReferralTimelineEventType;
  title: string;
  description: string;
  date: string;
  time: string;
  user: string;
}

export interface Referral {
  id: string;
  createdAt: string;
  status: ReferralStatus;
  candidateName: string;
  candidatePhone: string;
  recommendedBy: string;
  suggestedPosition?: string;
  department?: string;
  comment?: string;
  linkedCandidateId?: string;
  duplicateCandidateId?: string;
  archivedAt?: string;
  importSource: ReferralImportSource;
  timeline: ReferralTimelineEvent[];
}

export interface CreateReferralInput {
  candidateName: string;
  candidatePhone: string;
  recommendedBy: string;
  suggestedPosition?: string;
  department?: string;
  comment?: string;
  importSource?: ReferralImportSource;
}

export interface ReferralFiltersState {
  search: string;
  status: string;
  duplicatesOnly: boolean;
}

export const DEFAULT_REFERRAL_FILTERS: ReferralFiltersState = {
  search: "",
  status: "all",
  duplicatesOnly: false,
};

export interface ConvertReferralPrefill {
  fullName: string;
  phone: string;
  notes?: string;
}
