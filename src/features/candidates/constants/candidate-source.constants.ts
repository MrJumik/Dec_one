import type { CandidateSource } from "@/features/candidates/types/candidate.types";

export const CANDIDATE_SOURCE_OPTIONS: CandidateSource[] = [
  "work_ua",
  "linkedin",
  "djinni",
  "referral",
  "telegram",
  "website",
  "other",
];

export const DEFAULT_CANDIDATE_SOURCE: CandidateSource = "linkedin";
