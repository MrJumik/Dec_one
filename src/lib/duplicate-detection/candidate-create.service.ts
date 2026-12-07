import type { Candidate } from "@/features/candidates/types/candidate.types";
import { DuplicateDetectionService } from "@/lib/duplicate-detection/duplicate-detection.service";
import type {
  AddCandidateResult,
  CandidateLookupPort,
  DuplicateSearchInput,
  FindDuplicateOptions,
} from "@/lib/duplicate-detection/types";

export interface CreateCandidateOptions extends FindDuplicateOptions {
  allowDuplicate?: boolean;
}

export function buildDuplicateSearchInput(
  candidate: Pick<Candidate, "phone" | "email">
): DuplicateSearchInput {
  return {
    phone: candidate.phone,
    email: candidate.email,
  };
}

export function validateCandidateCreate(
  candidate: Candidate,
  lookup: CandidateLookupPort,
  options?: CreateCandidateOptions
): AddCandidateResult {
  const duplicate = new DuplicateDetectionService(lookup).findDuplicate(
    buildDuplicateSearchInput(candidate),
    { excludeCandidateId: options?.excludeCandidateId }
  );

  if (duplicate && !options?.allowDuplicate) {
    return { success: false, duplicate };
  }

  const enriched: Candidate = duplicate
    ? { ...candidate, duplicateOfCandidateId: duplicate.candidateId }
    : candidate;

  return { success: true, candidate: enriched };
}
