import type { NextResponse } from "next/server";

import type { ServerPrincipal } from "@/features/auth/utils/require-api-permission";
import { forbidden } from "@/features/auth/utils/require-api-permission";
import type { Candidate } from "@/features/candidates/types/candidate.types";
import { canAccessBase } from "@/features/candidates/utils/candidate-access";
import { candidateToScopeSubject } from "@/features/candidates/utils/candidate-scope";
import { resolveAccessibleBaseIds } from "@/lib/local-db/api-helpers";

import { createServerScopeChecker } from "./server-scope";

/** The candidate fields needed for server-side base and data-scope decisions. */
export type CandidateAccessSubject = Pick<Candidate, "base" | "recruiter"> &
  Partial<
    Pick<
      Candidate,
      | "id"
      | "owner"
      | "referralDepartment"
      | "referralEmployeeName"
      | "stage"
      | "fullName"
      | "phone"
      | "email"
      | "createdAt"
    >
  >;

export interface CandidateAccessChecker {
  canAccess: (candidate: CandidateAccessSubject) => boolean;
}

/**
 * Server-authoritative candidate boundary. Base grants come from the signed
 * principal; ownership/team scope is resolved through the persisted user
 * directory instead of any browser-supplied role or scope value.
 */
export async function createCandidateAccessChecker(
  principal: ServerPrincipal,
  accessibleBaseIds?: string[] | null
): Promise<CandidateAccessChecker> {
  const baseIds = accessibleBaseIds ?? (await resolveAccessibleBaseIds(principal));
  const checker = await createServerScopeChecker(principal);

  return {
    canAccess: (candidate) => {
      if (!canAccessBase(candidate.base, baseIds)) return false;

      return checker.canAccess(
        "candidates",
        candidateToScopeSubject(candidate as Candidate, checker.context)
      );
    },
  };
}

export async function canAccessCandidate(
  principal: ServerPrincipal,
  candidate: CandidateAccessSubject,
  accessibleBaseIds?: string[] | null
): Promise<boolean> {
  const access = await createCandidateAccessChecker(principal, accessibleBaseIds);
  return access.canAccess(candidate);
}

export function candidateAccessDenied(): NextResponse {
  return forbidden("You do not have access to this candidate.");
}
