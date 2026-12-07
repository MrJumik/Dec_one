import type { Candidate, CandidateSource } from "@/features/candidates/types/candidate.types";

export function isReferralSource(source?: CandidateSource): boolean {
  return source === "referral";
}

export function hasReferralBadge(candidate: Candidate): boolean {
  return isReferralSource(candidate.source) && Boolean(candidate.referralEmployeeName?.trim());
}

export function getReferralBadgeLabel(candidate: Candidate): string | null {
  if (!hasReferralBadge(candidate)) {
    return null;
  }
  return candidate.referralEmployeeName!.trim();
}

export function hasReferralFieldChanges(
  current: Candidate,
  updates: Partial<Candidate>
): boolean {
  return (
    (updates.source !== undefined && updates.source !== current.source) ||
    (updates.referralEmployeeName !== undefined &&
      updates.referralEmployeeName !== current.referralEmployeeName) ||
    (updates.referralDepartment !== undefined &&
      updates.referralDepartment !== current.referralDepartment) ||
    (updates.referralNotes !== undefined && updates.referralNotes !== current.referralNotes)
  );
}

export function sanitizeReferralUpdates(
  updates: Partial<Candidate>
): Partial<Candidate> {
  if (updates.source !== undefined && updates.source !== "referral") {
    return {
      ...updates,
      referralEmployeeName: undefined,
      referralDepartment: undefined,
      referralNotes: undefined,
    };
  }
  return updates;
}

export function buildReferralChangeDescription(
  previous: Candidate,
  next: Candidate
): string {
  const parts: string[] = [];

  if (previous.source !== next.source) {
    parts.push(`Candidate source updated.`);
  }

  if (next.source === "referral") {
    if (previous.referralEmployeeName !== next.referralEmployeeName && next.referralEmployeeName) {
      parts.push(`Referral employee: ${next.referralEmployeeName}.`);
    }
    if (previous.referralDepartment !== next.referralDepartment && next.referralDepartment) {
      parts.push(`Department: ${next.referralDepartment}.`);
    }
    if (previous.referralNotes !== next.referralNotes && next.referralNotes) {
      parts.push(`Notes updated.`);
    }
  }

  return parts.length > 0
    ? parts.join(" ")
    : "Referral information updated on candidate profile.";
}
