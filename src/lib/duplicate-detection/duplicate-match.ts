import type { Candidate } from "@/features/candidates/types/candidate.types";
import type { CandidateLookupRecord, DuplicateMatch } from "@/lib/duplicate-detection/types";

type DuplicateCandidateSource = Pick<
  Candidate,
  "id" | "fullName" | "phone" | "email" | "stage" | "recruiter" | "createdAt"
>;

/** The only shape the duplicate-confirmation UI needs from a matched candidate. */
export function toDuplicateMatch(candidate: DuplicateCandidateSource): DuplicateMatch {
  const lookup: CandidateLookupRecord = {
    id: candidate.id,
    fullName: candidate.fullName,
    phone: candidate.phone,
    email: candidate.email,
    stage: candidate.stage,
    recruiter: candidate.recruiter,
    createdAt: candidate.createdAt,
  };

  return {
    candidateId: candidate.id,
    matchedBy: "phone",
    candidate: lookup,
  };
}
