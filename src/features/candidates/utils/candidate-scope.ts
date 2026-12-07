import type { Candidate } from "@/features/candidates/types/candidate.types";
import { buildScopeSubject } from "@/lib/access-control/subjects";
import type { ScopeContext, ScopeSubject } from "@/lib/access-control/types";

export function candidateToScopeSubject(
  candidate: Candidate,
  context: ScopeContext
): ScopeSubject {
  return buildScopeSubject(context, {
    id: candidate.id,
    ownerId: candidate.owner?.id,
    ownerName: candidate.owner?.name ?? candidate.recruiter,
    department: candidate.referralDepartment,
    relatedNames: [candidate.recruiter, candidate.referralEmployeeName],
  });
}
