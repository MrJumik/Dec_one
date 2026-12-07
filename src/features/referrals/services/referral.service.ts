import { format } from "date-fns";

import type {
  CreateReferralInput,
  Referral,
  ReferralTimelineEvent,
  ReferralTimelineEventType,
} from "@/features/referrals/types/referral.types";
import type { CandidateLookupPort, DuplicateMatch } from "@/lib/duplicate-detection/types";
import { DuplicateDetectionService } from "@/lib/duplicate-detection/duplicate-detection.service";

function createReferralId(): string {
  return `ref-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function formatTime(date = new Date()): string {
  return format(date, "hh:mm a");
}

export function buildReferralTimelineEvent(
  type: ReferralTimelineEventType,
  title: string,
  description: string,
  user: string,
  date = format(new Date(), "yyyy-MM-dd"),
  time = formatTime()
): ReferralTimelineEvent {
  return {
    id: `ref-tl-${type}-${Date.now()}`,
    type,
    title,
    description,
    date,
    time,
    user,
  };
}

export interface CreateReferralResult {
  referral: Referral;
  duplicateMatch: DuplicateMatch | null;
}

export function createReferralRecord(
  input: CreateReferralInput,
  lookup: CandidateLookupPort,
  actorName: string
): CreateReferralResult {
  const duplicateMatch = new DuplicateDetectionService(lookup).findDuplicate({
    phone: input.candidatePhone,
  });
  const createdAt = format(new Date(), "yyyy-MM-dd");
  const status = duplicateMatch ? "duplicate" : "new";

  const createdEvent = buildReferralTimelineEvent(
    "recommendation_created",
    "Recommendation Created",
    `${input.candidateName} recommended by ${input.recommendedBy}.`,
    actorName,
    createdAt
  );

  const timeline: ReferralTimelineEvent[] = [createdEvent];

  if (duplicateMatch) {
    timeline.unshift(
      buildReferralTimelineEvent(
        "duplicate_detected",
        "Duplicate Detected",
        `Phone matches existing candidate ${duplicateMatch.candidate.fullName}.`,
        actorName,
        createdAt
      )
    );
  }

  const referral: Referral = {
    id: createReferralId(),
    createdAt,
    status,
    candidateName: input.candidateName.trim(),
    candidatePhone: input.candidatePhone.trim(),
    recommendedBy: input.recommendedBy.trim(),
    suggestedPosition: input.suggestedPosition?.trim() || undefined,
    department: input.department?.trim() || undefined,
    comment: input.comment?.trim() || undefined,
    duplicateCandidateId: duplicateMatch?.candidateId,
    importSource: input.importSource ?? "manual",
    timeline,
  };

  return { referral, duplicateMatch };
}

export function applyReferralConversion(
  referral: Referral,
  candidateId: string,
  actorName: string
): Referral {
  const convertedEvent = buildReferralTimelineEvent(
    "recommendation_converted",
    "Recommendation Converted",
    `Converted to candidate profile.`,
    actorName
  );

  return {
    ...referral,
    status: "converted",
    linkedCandidateId: candidateId,
    timeline: [convertedEvent, ...referral.timeline],
  };
}

export function applyReferralRestore(referral: Referral, actorName: string): Referral {
  return {
    ...referral,
    archivedAt: undefined,
    timeline: [
      buildReferralTimelineEvent(
        "status_changed",
        "Recommendation Restored",
        `${referral.candidateName} restored from archive.`,
        actorName
      ),
      ...referral.timeline,
    ],
  };
}

export interface UpdateReferralInput {
  candidateName?: string;
  candidatePhone?: string;
  recommendedBy?: string;
  suggestedPosition?: string;
  department?: string;
  comment?: string;
  status?: Referral["status"];
}

export function updateReferralRecord(
  referral: Referral,
  updates: UpdateReferralInput,
  lookup: CandidateLookupPort,
  actorName: string
): Referral {
  const candidatePhone = updates.candidatePhone?.trim() ?? referral.candidatePhone;
  const duplicateMatch = new DuplicateDetectionService(lookup).findDuplicate({ phone: candidatePhone });

  let status = updates.status ?? referral.status;
  let duplicateCandidateId = referral.duplicateCandidateId;

  if (duplicateMatch) {
    duplicateCandidateId = duplicateMatch.candidateId;
    if (status === "new" || status === "contacted" || status === "waiting") {
      status = "duplicate";
    }
  } else if (referral.status === "duplicate" && status === "duplicate") {
    status = "new";
    duplicateCandidateId = undefined;
  } else if (!duplicateMatch) {
    duplicateCandidateId = undefined;
  }

  const timeline = [...referral.timeline];

  if (candidatePhone !== referral.candidatePhone && duplicateMatch) {
    timeline.unshift(
      buildReferralTimelineEvent(
        "duplicate_detected",
        "Duplicate Detected",
        `Phone matches existing candidate ${duplicateMatch.candidate.fullName}.`,
        actorName
      )
    );
  }

  return {
    ...referral,
    candidateName: updates.candidateName?.trim() ?? referral.candidateName,
    candidatePhone,
    recommendedBy: updates.recommendedBy?.trim() ?? referral.recommendedBy,
    suggestedPosition:
      updates.suggestedPosition !== undefined
        ? updates.suggestedPosition.trim() || undefined
        : referral.suggestedPosition,
    department:
      updates.department !== undefined ? updates.department.trim() || undefined : referral.department,
    comment: updates.comment !== undefined ? updates.comment.trim() || undefined : referral.comment,
    status,
    duplicateCandidateId,
    timeline,
  };
}

export function applyReferralArchive(referral: Referral, actorName: string): Referral {
  return {
    ...referral,
    archivedAt: format(new Date(), "yyyy-MM-dd"),
    timeline: [
      buildReferralTimelineEvent(
        "archived",
        "Recommendation Archived",
        `${referral.candidateName} moved to archive.`,
        actorName
      ),
      ...referral.timeline,
    ],
  };
}

export function buildConvertPrefill(referral: Referral) {
  return {
    fullName: referral.candidateName,
    phone: referral.candidatePhone,
    notes: referral.comment,
  };
}

export function canConvertReferral(referral: Referral): boolean {
  return referral.status !== "duplicate" && referral.status !== "converted" && !referral.archivedAt;
}
