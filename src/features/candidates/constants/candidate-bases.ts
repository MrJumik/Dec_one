/**
 * Logical candidate bases. Only two real bases exist: Dec 1 and Mass.
 * `all` is a UI filter, not a stored base.
 *
 * Values are stable slugs used by the UI and persisted data. Supabase stores
 * the matching UUID from `candidate_bases`.
 */
export const CANDIDATE_BASE_IDS = ["dec_1", "mass"] as const;

export type CandidateBaseId = (typeof CANDIDATE_BASE_IDS)[number];

export const ALL_CANDIDATE_BASES = "all" as const;
export type CandidateBaseFilterId = CandidateBaseId | typeof ALL_CANDIDATE_BASES;

/** Slugs used by older persisted records before the base rename. */
const LEGACY_CANDIDATE_BASE_IDS: Readonly<Record<string, CandidateBaseId>> = {
  rd_business_units: "dec_1",
  mass_hiring: "mass",
};

export interface CandidateBaseDefinition {
  id: CandidateBaseId;
  name: string;
  descriptionKey: string;
  /** Additional localized/abbreviated terms available to candidate search. */
  searchLabels: readonly string[];
  dbId: string;
  sortOrder: number;
}

export const CANDIDATE_BASES: readonly CandidateBaseDefinition[] = [
  {
    id: "dec_1",
    name: "Dec 1",
    descriptionKey: "candidateBases.descriptions.dec_1",
    searchLabels: [
      "dec 1",
      "dec1",
      "dec_1",
      "dec",
      "bu",
      "b.u.",
      "rnd",
      "r&d",
      "eng",
      "engineering",
      "бізнес-підрозділи",
      "дослідження та розробки",
      "інженерія",
    ],
    dbId: "00000000-0000-4000-8000-000000000302",
    sortOrder: 1,
  },
  {
    id: "mass",
    name: "Mass",
    descriptionKey: "candidateBases.descriptions.mass",
    searchLabels: ["mass", "mass hiring", "масовий найм", "виробництво", "production"],
    dbId: "00000000-0000-4000-8000-000000000301",
    sortOrder: 2,
  },
] as const;

export const DEFAULT_CANDIDATE_BASE_ID: CandidateBaseId = "mass";

export function isCandidateBaseId(value: unknown): value is CandidateBaseId {
  return typeof value === "string" && CANDIDATE_BASE_IDS.includes(value as CandidateBaseId);
}

export function normalizeCandidateBaseId(value: unknown): CandidateBaseId | null {
  if (isCandidateBaseId(value)) return value;
  if (typeof value !== "string") return null;
  return LEGACY_CANDIDATE_BASE_IDS[value] ?? null;
}

export function normalizeCandidateBaseIds(
  value: readonly unknown[] | null | undefined
): CandidateBaseId[] | null {
  if (value === null || value === undefined) return null;
  return Array.from(
    new Set(
      value
        .map((entry) => normalizeCandidateBaseId(entry))
        .filter((entry): entry is CandidateBaseId => entry !== null)
    )
  );
}

export function isCandidateBaseFilterId(value: unknown): value is CandidateBaseFilterId {
  return value === ALL_CANDIDATE_BASES || normalizeCandidateBaseId(value) !== null;
}

export function getCandidateBaseFilterId(
  value: CandidateBaseFilterId | string | null | undefined
): CandidateBaseId | null {
  if (!value || value === ALL_CANDIDATE_BASES) return null;
  return normalizeCandidateBaseId(value);
}

export function getCandidateBase(id: string | undefined | null): CandidateBaseDefinition {
  const normalized = normalizeCandidateBaseId(id);
  return CANDIDATE_BASES.find((base) => base.id === normalized) ?? CANDIDATE_BASES[0];
}

export function getCandidateBaseDbId(id: string | undefined | null): string {
  return getCandidateBase(id).dbId;
}

export function getCandidateBaseFromDbId(dbId: string | undefined | null): CandidateBaseId {
  return CANDIDATE_BASES.find((base) => base.dbId === dbId)?.id ?? DEFAULT_CANDIDATE_BASE_ID;
}
