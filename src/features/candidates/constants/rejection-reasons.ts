/**
 * Rejection reasons shown in the dedicated «Відмова» dialog on the candidate
 * profile. `security_failed` is also applied automatically when a security
 * check is marked as failed.
 */
export const CANDIDATE_REJECTION_REASONS = [
  { id: "not_suitable", labelKey: "notSuitable" },
  { id: "declined", labelKey: "declined" },
  { id: "no_response", labelKey: "noResponse" },
  { id: "security_failed", labelKey: "securityFailed", automatic: true },
  { id: "counter_offer", labelKey: "counterOffer" },
] as const;

export type CandidateRejectionReasonId =
  (typeof CANDIDATE_REJECTION_REASONS)[number]["id"];

export const CANDIDATE_REJECTION_REASON_IDS: readonly CandidateRejectionReasonId[] =
  CANDIDATE_REJECTION_REASONS.map((reason) => reason.id);
