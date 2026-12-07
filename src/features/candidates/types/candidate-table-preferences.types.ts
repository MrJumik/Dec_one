export const CANDIDATE_TABLE_COLUMN_IDS = [
  "fullName",
  "fullNameEn",
  "age",
  "phone",
  "position",
  "recruiter",
  "currentStage",
  "createdAt",
] as const;

export type CandidateTableColumnId = (typeof CANDIDATE_TABLE_COLUMN_IDS)[number];

/** Translation keys under `candidates.table` for each preference column id. */
export const CANDIDATE_TABLE_COLUMN_LABEL_KEYS = {
  fullName: "fullName",
  fullNameEn: "fullNameEn",
  age: "age",
  phone: "phone",
  position: "position",
  recruiter: "recruiter",
  currentStage: "currentStage",
  createdAt: "created",
} as const satisfies Record<CandidateTableColumnId, string>;

export interface CandidateTablePreferences {
  /** All preference columns in display order, including hidden ones. */
  order: CandidateTableColumnId[];
  hidden: CandidateTableColumnId[];
}

const COLUMN_ID_SET: ReadonlySet<string> = new Set<string>(CANDIDATE_TABLE_COLUMN_IDS);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

export function isCandidateTableColumnId(value: unknown): value is CandidateTableColumnId {
  return typeof value === "string" && COLUMN_ID_SET.has(value);
}

function normalizeColumnIds(value: unknown): CandidateTableColumnId[] {
  if (!Array.isArray(value)) return [];

  const seen: CandidateTableColumnId[] = [];
  for (const entry of value) {
    if (isCandidateTableColumnId(entry) && !seen.includes(entry)) seen.push(entry);
  }
  return seen;
}

export function getDefaultCandidateTablePreferences(): CandidateTablePreferences {
  return { order: [...CANDIDATE_TABLE_COLUMN_IDS], hidden: [] };
}

export function normalizeCandidateTablePreferences(value: unknown): CandidateTablePreferences {
  const source = isRecord(value) ? value : {};
  const order = normalizeColumnIds(source.order);

  for (const columnId of CANDIDATE_TABLE_COLUMN_IDS) {
    if (!order.includes(columnId)) order.push(columnId);
  }

  const hidden = normalizeColumnIds(source.hidden).filter((columnId) => order.includes(columnId));
  return { order, hidden };
}

export function isCandidateTablePreferences(value: unknown): value is CandidateTablePreferences {
  if (!isRecord(value) || !Array.isArray(value.order) || !Array.isArray(value.hidden)) {
    return false;
  }

  return [...value.order, ...value.hidden].every(isCandidateTableColumnId);
}

export function isDefaultCandidateTablePreferences(value: CandidateTablePreferences): boolean {
  return (
    value.hidden.length === 0 &&
    value.order.every((columnId, index) => CANDIDATE_TABLE_COLUMN_IDS[index] === columnId)
  );
}
