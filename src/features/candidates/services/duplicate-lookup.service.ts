"use client";

import type { DuplicateMatch } from "@/lib/duplicate-detection/types";

const DUPLICATE_LOOKUP_PATH = "/api/local/candidates/duplicate-lookup";

interface DuplicateLookupInput {
  phone?: string;
  email?: string;
  fullName?: string;
  position?: string;
  excludeCandidateId?: string;
}

interface DuplicateLookupResponse {
  data?: DuplicateMatch | null;
  message?: string;
}

async function findAcrossAllBases(input: DuplicateLookupInput): Promise<DuplicateMatch | null> {
  const response = await fetch(DUPLICATE_LOOKUP_PATH, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(input),
  });
  const payload = (await response.json().catch(() => null)) as DuplicateLookupResponse | null;

  if (!response.ok) {
    throw new Error(payload?.message ?? `Duplicate lookup failed (${response.status}).`);
  }

  return payload?.data ?? null;
}

export const duplicateLookupService = { findAcrossAllBases };
