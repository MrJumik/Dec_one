import type { Candidate } from "@/features/candidates/types/candidate.types";

/** Fields that can be maintained independently from the core candidate row. */
export type CandidateExtensionPatch = Partial<
  Pick<
    Candidate,
    | "documents"
    | "timeline"
    | "activityTimeline"
    | "interactions"
    | "automation"
    | "fieldValues"
    | "age"
    | "district"
    | "availableFrom"
    | "experience"
    | "riskReason"
    | "riskReasons"
    | "avatarColor"
    | "referralId"
    | "referralDepartment"
    | "referralNotes"
    | "duplicateOfCandidateId"
    | "initials"
    | "seniority"
    | "sourceId"
    | "sourceLabel"
    | "source"
    | "vacancyId"
    | "departmentId"
    | "rejectionReasonId"
    | "rejectionReasonLabel"
    | "firstContactAt"
    | "offerSentAt"
    | "offerAcceptedAt"
    | "hiredAt"
  >
>;
