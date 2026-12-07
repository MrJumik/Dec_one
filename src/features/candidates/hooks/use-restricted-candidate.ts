"use client";

import { useQuery } from "@tanstack/react-query";

import { candidateKeys } from "@/features/candidates/constants/query-keys";
import { restrictedCandidateService } from "@/features/candidates/services/restricted-candidate.service";
import { isDataQueryEnabled } from "@/lib/demo/config";

/**
 * Identity-only fallback for profiles the regular candidate query cannot read.
 * It is enabled only after the full query has settled without a candidate.
 */
export function useRestrictedCandidate(id: string, enabled: boolean) {
  return useQuery({
    queryKey: candidateKeys.restricted(id),
    queryFn: () => restrictedCandidateService.fetchRestrictedCandidate(id),
    enabled: Boolean(id) && enabled && isDataQueryEnabled(),
    staleTime: 60_000,
  });
}
