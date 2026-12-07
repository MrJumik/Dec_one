import type { AnalyticsActor } from "@/features/analytics/types/analytics.types";
import type { CandidateAccessChecker } from "@/lib/access-control/candidate-access";
import type { Candidate } from "@/features/candidates/types/candidate.types";
import { ensureCandidateNameFields } from "@/features/candidates/utils/candidate-name";
import {
  findExistingBridgeCandidate,
  toBridgeDuplicateMatch,
} from "@/lib/duplicate-detection/bridge-candidate-lookup";
import type { AddCandidateResult } from "@/lib/duplicate-detection/types";
import { insertCandidate } from "@/lib/local-db/candidate-db";

export interface CreatePersistedCandidateInput {
  candidate: Candidate;
  access: CandidateAccessChecker;
  accessibleBaseIds: string[] | null;
  allowDuplicate?: boolean;
  actor?: AnalyticsActor;
}

/**
 * Shared server-side tail of `createCandidateRecord`: normalize, block duplicates
 * across all bases and archived records, and persist. Both the local API and the
 * bridge API go through this path so duplicate semantics cannot drift.
 */
export async function createPersistedCandidate(
  input: CreatePersistedCandidateInput
): Promise<AddCandidateResult> {
  const candidate = ensureCandidateNameFields(input.candidate);

  if (!input.allowDuplicate) {
    const match = await findExistingBridgeCandidate({
      profileUrl: candidate.profileUrl,
      phone: candidate.phone,
      email: candidate.email,
    });
    if (match) {
      return {
        success: false,
        duplicate: toBridgeDuplicateMatch(match, input.access.canAccess(match.candidate)),
      };
    }
  }

  const created = await insertCandidate(candidate, input.actor);
  return { success: true, candidate: created };
}
