"use client";

import type {
  RestrictedCandidateProfile,
  RestrictedCandidateResponse,
} from "@/features/candidates/types/restricted-candidate.types";

async function fetchRestrictedCandidate(id: string): Promise<RestrictedCandidateProfile | null> {
  const response = await fetch(`/api/local/candidates/${encodeURIComponent(id)}/restricted`);
  if (response.status === 404) return null;

  const payload = (await response.json().catch(() => null)) as RestrictedCandidateResponse | null;
  if (!response.ok) {
    throw new Error(`Restricted candidate lookup failed (${response.status}).`);
  }

  return payload?.data ?? null;
}

export const restrictedCandidateService = { fetchRestrictedCandidate };
