import type { Candidate } from "@/features/candidates/types/candidate.types";
import {
  isPhoneSearchable,
  canonicalizePhone,
} from "@/lib/duplicate-detection/normalize-phone";
import { toDuplicateLookupRecord } from "@/lib/duplicate-detection/duplicate-lookup";
import type { DuplicateMatch } from "@/lib/duplicate-detection/types";
import { listCandidates } from "@/lib/local-db/candidate-db";

export interface BridgeCandidateLookupInput {
  profileUrl?: string;
  phone?: string;
  email?: string;
  fullName?: string;
}

export interface BridgeCandidateMatch {
  candidate: Candidate;
  matchedBy: "phone" | "email" | "profileUrl" | "fullName";
}

/** Shape returned to the extension by the Bridge lookup endpoint. */
export interface BridgeExistingCandidate {
  id: string;
  fullName: string;
  recruiter: string;
  matchedBy: BridgeCandidateMatch["matchedBy"];
  restricted: boolean;
  stage?: string;
  position?: string;
}

/**
 * Bridge candidates can be saved without a phone, so the exact source profile
 * URL is the primary identity key. Phone and email remain fallback keys.
 */
export function findBridgeCandidateMatch(
  candidates: readonly Candidate[],
  input: BridgeCandidateLookupInput
): BridgeCandidateMatch | null {
  const profileUrl = input.profileUrl?.trim() ?? "";
  const phone = canonicalizePhone(input.phone ?? "");
  const email = input.email?.trim().toLowerCase() ?? "";
  const fullName = (input.fullName ?? "").toLocaleLowerCase().replace(/\s+/g, " ").trim();

  if (profileUrl) {
    const match = candidates.find((candidate) => candidate.profileUrl?.trim() === profileUrl);
    if (match) return { candidate: match, matchedBy: "profileUrl" };
  }

  if (phone && isPhoneSearchable(phone)) {
    const match = candidates.find(
      (candidate) => canonicalizePhone(candidate.phone) === phone
    );
    if (match) return { candidate: match, matchedBy: "phone" };
  }

  if (email) {
    const match = candidates.find(
      (candidate) => candidate.email.trim().toLowerCase() === email
    );
    if (match) return { candidate: match, matchedBy: "email" };
  }

  if (fullName) {
    const match = candidates.find(
      (candidate) =>
        candidate.fullName.toLocaleLowerCase().replace(/\s+/g, " ").trim() === fullName
    );
    if (match) return { candidate: match, matchedBy: "fullName" };
  }

  return null;
}

/** Duplicate checks intentionally span every base, including archived records. */
export async function findExistingBridgeCandidate(
  input: BridgeCandidateLookupInput
): Promise<BridgeCandidateMatch | null> {
  return findBridgeCandidateMatch(await listCandidates({ includeArchived: true }), input);
}

export function toBridgeExistingCandidate(
  match: BridgeCandidateMatch,
  canAccess: boolean
): BridgeExistingCandidate {
  const record = toDuplicateLookupRecord(match.candidate, canAccess);
  return {
    id: record.id,
    fullName: record.fullName,
    recruiter: record.recruiter || match.candidate.recruiter || "Not assigned",
    matchedBy: match.matchedBy,
    restricted: record.restricted === true,
    ...(record.stage ? { stage: String(record.stage) } : {}),
    ...(record.position ? { position: record.position } : {}),
  };
}

export function toBridgeDuplicateMatch(
  match: BridgeCandidateMatch,
  canAccess: boolean
): DuplicateMatch {
  return {
    candidateId: match.candidate.id,
    matchedBy: match.matchedBy,
    candidate: toDuplicateLookupRecord(match.candidate, canAccess),
  };
}
