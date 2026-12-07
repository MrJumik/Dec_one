import {
  CANDIDATE_BASE_IDS,
  DEFAULT_CANDIDATE_BASE_ID,
  normalizeCandidateBaseId,
  normalizeCandidateBaseIds,
} from "@/features/candidates/constants/candidate-bases";
import type { User } from "@/features/auth/types/auth.types";

type BaseAccessSubject =
  | User
  | {
      id?: string;
      role?: string | null;
      allowedBaseIds?: string[] | null;
    }
  | null
  | undefined;

/** `null` means unrestricted access; an empty array means no accessible bases. */
export function getAccessibleBaseIds(
  user: BaseAccessSubject,
  managedUser?: BaseAccessSubject
): string[] | null {
  const role = managedUser?.role ?? user?.role;
  if (role === "super_admin" || role === "admin" || role === "team_lead") {
    return [...CANDIDATE_BASE_IDS];
  }

  const configured = managedUser?.allowedBaseIds ?? user?.allowedBaseIds;
  if (configured === undefined || configured === null) {
    return [...CANDIDATE_BASE_IDS];
  }

  return normalizeCandidateBaseIds(configured) ?? [];
}

export function canAccessBase(
  baseId: string | undefined,
  accessibleBaseIds: readonly string[] | null
): boolean {
  if (accessibleBaseIds === null) return true;
  const normalized = normalizeCandidateBaseId(baseId ?? DEFAULT_CANDIDATE_BASE_ID);
  if (!normalized) return false;
  return (normalizeCandidateBaseIds(accessibleBaseIds) ?? []).includes(normalized);
}
