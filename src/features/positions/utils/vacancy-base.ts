import {
  CANDIDATE_BASE_IDS,
  DEFAULT_CANDIDATE_BASE_ID,
  getCandidateBaseFilterId,
  normalizeCandidateBaseId,
  type CandidateBaseFilterId,
  type CandidateBaseId,
} from "@/features/candidates/constants/candidate-bases";
import type { Position } from "@/features/positions/types/position.types";

type VacancyBaseSource = Pick<Position, "baseIds">;

export type VacancyBaseResolution =
  | { ok: true; baseId: CandidateBaseId }
  | { ok: false; code: string; message: string };

function filterAccessibleBaseIds(accessibleBaseIds: readonly string[] | null): CandidateBaseId[] {
  if (accessibleBaseIds === null) return [...CANDIDATE_BASE_IDS];
  return Array.from(
    new Set(
      accessibleBaseIds
        .map((baseId) => normalizeCandidateBaseId(baseId))
        .filter((baseId): baseId is CandidateBaseId => baseId !== null)
    )
  );
}

/**
 * Resolves the one base a new candidate must be added to from the selected
 * vacancy. A vacancy may be visible in several bases; the caller's active base
 * is preferred when it is one of them. Vacancies without an explicit binding
 * are treated as unrestricted and fall back to the active/default base.
 */
export function resolveVacancyBase(
  vacancy: VacancyBaseSource,
  accessibleBaseIds: readonly string[] | null,
  preferredBase?: CandidateBaseFilterId | string | null
): VacancyBaseResolution {
  const accessible = filterAccessibleBaseIds(accessibleBaseIds);
  if (accessible.length === 0) {
    return {
      ok: false,
      code: "no_accessible_base",
      message: "No candidate base is available for this user.",
    };
  }

  const preferred = getCandidateBaseFilterId(preferredBase);
  const boundBaseIds = Array.from(
    new Set(
      (vacancy.baseIds ?? [])
        .map((baseId) => normalizeCandidateBaseId(baseId))
        .filter((baseId): baseId is CandidateBaseId => baseId !== null)
    )
  );
  const availableBaseIds = boundBaseIds.length > 0 ? boundBaseIds : accessible;

  const accessibleBoundBaseIds = availableBaseIds.filter((baseId) => accessible.includes(baseId));
  if (accessibleBoundBaseIds.length === 0) {
    return {
      ok: false,
      code: "vacancy_base_unavailable",
      message: "The selected vacancy is not available in an accessible candidate base.",
    };
  }

  if (preferred && accessibleBoundBaseIds.includes(preferred)) {
    return { ok: true, baseId: preferred };
  }

  const fallback = accessible.includes(DEFAULT_CANDIDATE_BASE_ID)
    ? DEFAULT_CANDIDATE_BASE_ID
    : accessible[0];
  return { ok: true, baseId: accessibleBoundBaseIds[0] ?? fallback };
}

/** True when a vacancy should be visible under the current base filter. */
export function vacancyMatchesBaseFilter(
  vacancy: VacancyBaseSource,
  baseFilter: CandidateBaseFilterId | null | undefined
): boolean {
  const baseId = getCandidateBaseFilterId(baseFilter ?? null);
  if (!baseId) return true;
  return (
    !vacancy.baseIds?.length ||
    vacancy.baseIds.some((candidateBaseId) => normalizeCandidateBaseId(candidateBaseId) === baseId)
  );
}
