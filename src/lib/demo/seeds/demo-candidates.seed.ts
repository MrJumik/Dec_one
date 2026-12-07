import type { Candidate } from "@/features/candidates/types/candidate.types";

// Demo candidate seed data was intentionally removed. Candidates are now
// created by users; the helpers below remain for compatibility and return 0.
export const DEMO_CANDIDATES: Candidate[] = [];

export function countDemoPipelineCandidates(): number {
  return 0;
}

export function countDemoInterviewsScheduled(): number {
  return 0;
}

export function countDemoOffersSent(): number {
  return 0;
}

export function countDemoHired(): number {
  return 0;
}

export function countDemoRejected(): number {
  return 0;
}
