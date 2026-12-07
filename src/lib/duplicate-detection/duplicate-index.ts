import { normalizePhone } from "@/lib/duplicate-detection/normalize-phone";

export interface CandidatePhoneRecord {
  id: string;
  phone: string;
  duplicateOfCandidateId?: string;
}

/** Builds a normalized phone → candidate ids index. */
export function buildDuplicatePhoneIndex(
  records: CandidatePhoneRecord[]
): Map<string, string[]> {
  const index = new Map<string, string[]>();

  for (const record of records) {
    const key = normalizePhone(record.phone);
    if (!key) {
      continue;
    }
    const bucket = index.get(key) ?? [];
    bucket.push(record.id);
    index.set(key, bucket);
  }

  return index;
}

/** Returns candidate ids that share a phone with at least one other candidate. */
export function getDuplicateCandidateIds(records: CandidatePhoneRecord[]): Set<string> {
  const duplicateIds = new Set<string>();
  const index = buildDuplicatePhoneIndex(records);

  for (const ids of index.values()) {
    if (ids.length > 1) {
      ids.forEach((id) => duplicateIds.add(id));
    }
  }

  return duplicateIds;
}

export function isDuplicateCandidate(
  records: CandidatePhoneRecord[],
  candidateId: string
): boolean {
  const record = records.find((entry) => entry.id === candidateId);
  if (!record) {
    return false;
  }

  if (record.duplicateOfCandidateId) {
    return true;
  }

  return getDuplicateCandidateIds(records).has(candidateId);
}

/** Returns the first linked candidate id with the same phone (excluding self). */
export function findLinkedDuplicateCandidateId(
  records: CandidatePhoneRecord[],
  candidateId: string
): string | null {
  const record = records.find((entry) => entry.id === candidateId);
  if (!record) {
    return null;
  }

  if (record.duplicateOfCandidateId) {
    return record.duplicateOfCandidateId;
  }

  const key = normalizePhone(record.phone);
  if (!key) {
    return null;
  }

  const index = buildDuplicatePhoneIndex(records);
  const matches = index.get(key) ?? [];
  return matches.find((id) => id !== candidateId) ?? null;
}

export function filterDuplicateCandidates<T extends CandidatePhoneRecord>(
  records: T[],
  duplicatesOnly: boolean
): T[] {
  if (!duplicatesOnly) {
    return records;
  }

  const duplicateIds = getDuplicateCandidateIds(records);
  return records.filter(
    (record) => duplicateIds.has(record.id) || Boolean(record.duplicateOfCandidateId)
  );
}
