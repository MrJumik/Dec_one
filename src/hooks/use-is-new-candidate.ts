"use client";

import { useCandidateSeenStore } from "@/features/candidates/stores/candidate-seen.store";
import type { CandidatePoolStatus } from "@/features/candidates/types/candidate-import.types";
import { useMounted } from "@/hooks/use-mounted";

function useIsNewCandidate(
  candidateId: string,
  poolStatus?: CandidatePoolStatus,
): boolean {
  const mounted = useMounted();
  const isSeen = useCandidateSeenStore((state) => state.isSeen(candidateId));

  if (poolStatus !== "new") {
    return false;
  }

  return mounted && !isSeen;
}

export { useIsNewCandidate };
