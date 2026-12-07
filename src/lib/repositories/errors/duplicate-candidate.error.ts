import type { Candidate } from "@/features/candidates/types/candidate.types";

export class DuplicateCandidateError extends Error {
  readonly candidate: Candidate;

  constructor(candidate: Candidate) {
    super(`Duplicate candidate found for phone: ${candidate.phone}`);
    this.name = "DuplicateCandidateError";
    this.candidate = candidate;
  }
}
