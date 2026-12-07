import type { Candidate } from "@/features/candidates/types/candidate.types";
import type { CandidateLookupRecord } from "@/lib/duplicate-detection/types";

export type DuplicateLookupCandidateSource = Pick<
  Candidate,
  "id" | "fullName" | "phone" | "email" | "stage" | "recruiter" | "base" | "position" | "createdAt"
>;

/**
 * Projects a candidate to the smallest shape a duplicate dialog needs.
 * Callers without access receive identity fields only — never pipeline,
 * position, contact details, documents or notes.
 */
export function toDuplicateLookupRecord(
  candidate: DuplicateLookupCandidateSource,
  canAccess: boolean
): CandidateLookupRecord {
  if (!canAccess) {
    return {
      id: candidate.id,
      fullName: candidate.fullName,
      recruiter: candidate.recruiter,
      restricted: true,
    };
  }

  return {
    id: candidate.id,
    fullName: candidate.fullName,
    phone: candidate.phone,
    email: candidate.email,
    stage: candidate.stage,
    recruiter: candidate.recruiter,
    createdAt: candidate.createdAt,
    base: candidate.base,
    position: candidate.position,
  };
}
