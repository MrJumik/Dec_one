import type { CandidateStage } from "@/features/candidates/types/candidate.types";

export type DuplicateMatchField =
  | "phone"
  | "email"
  | "linkedin"
  | "telegram"
  | "profileUrl"
  | "fullName";

export interface CandidateLookupRecord {
  id: string;
  fullName: string;
  /** Omitted when the caller cannot access the matched candidate. */
  phone?: string;
  email?: string;
  /** Omitted when the caller cannot access the matched candidate. */
  stage?: CandidateStage;
  recruiter: string;
  createdAt?: string;
  base?: string;
  position?: string;
  /** True when only identity fields were returned to the caller. */
  restricted?: boolean;
}

export interface DuplicateMatch {
  candidateId: string;
  matchedBy: DuplicateMatchField;
  candidate: CandidateLookupRecord;
}

export interface DuplicateSearchInput {
  /** Required — primary duplicate key. */
  phone: string;
  /** Reserved for import / future channels. */
  email?: string;
  linkedIn?: string;
  telegram?: string;
}

export interface FindDuplicateOptions {
  excludeCandidateId?: string;
}

export interface CandidateLookupPort {
  findByPhone(phone: string): CandidateLookupRecord | null;
  findByEmail?(email: string): CandidateLookupRecord | null;
  findByLinkedIn?(profileUrl: string): CandidateLookupRecord | null;
  findByTelegram?(handle: string): CandidateLookupRecord | null;
}

export interface AddCandidateDuplicateBlock {
  success: false;
  duplicate: DuplicateMatch;
}

export interface AddCandidateSuccess {
  success: true;
  candidate: import("@/features/candidates/types/candidate.types").Candidate;
}

export type AddCandidateResult = AddCandidateSuccess | AddCandidateDuplicateBlock;
