import type { LocalEntityKind } from "@/lib/local-db/entity-kinds";
import {
  deleteEntityPayloads,
  listEntityPayloads,
  listPreferencePayloads,
  readPreferencePayload,
  upsertEntityPayloads,
  writePreferencePayload,
} from "@/lib/local-db/store";

export type { LocalEntityKind } from "@/lib/local-db/entity-kinds";

const SINGLETON_ID = "__singleton__";
const SINGLETON_KINDS: ReadonlySet<LocalEntityKind> = new Set([
  "settings",
  "fieldRules",
]);

function resolveEntityId(kind: LocalEntityKind, item: unknown): string {
  if (SINGLETON_KINDS.has(kind)) return SINGLETON_ID;

  const record = item as { id?: unknown; baseId?: unknown } | null;

  // Stage ids are stable only inside a base. Namespacing keeps two bases free
  // to seed the same default ids without overwriting each other's rows.
  if (kind === "pipelineStages") {
    const id = typeof record?.id === "string" ? record.id.trim() : "";
    const baseId = typeof record?.baseId === "string" ? record.baseId.trim() : "";
    return id && baseId ? `${baseId}:${id}` : SINGLETON_ID;
  }

  const value = record?.id;
  return typeof value === "string" && value.trim() ? value : SINGLETON_ID;
}

function parsePayload<T>(payload: string): T | null {
  try {
    return JSON.parse(payload) as T;
  } catch {
    return null;
  }
}

/** Lists persisted entities without deleting anything that is not in the request. */
export async function listLocalEntities<T>(kind: LocalEntityKind): Promise<T[]> {
  const rows = await listEntityPayloads(kind);

  return rows
    .map((row) => parsePayload<T>(row.payload))
    .filter((item): item is T => item !== null);
}

export interface LocalEntityRecord<T> {
  /** Storage key, which can differ from the payload id for legacy rows. */
  entityId: string;
  value: T;
}

/**
 * Lists persisted entities together with their storage key. Callers that keep
 * a stable id inside the payload use the key to prefer the canonical row when
 * a legacy namespace still exists alongside it.
 */
export async function listLocalEntityRecords<T>(
  kind: LocalEntityKind
): Promise<LocalEntityRecord<T>[]> {
  const rows = await listEntityPayloads(kind);

  return rows.flatMap((row) => {
    const value = parsePayload<T>(row.payload);
    return value === null ? [] : [{ entityId: row.entity_id, value }];
  });
}

/** Removes all persisted entities of a kind; no other kinds are affected. */
export async function clearLocalEntities(kind: LocalEntityKind): Promise<number> {
  return deleteEntityPayloads(kind);
}

/** Upserts by stable id. Existing rows are overwritten only with newer data. */
export async function upsertLocalEntities<T>(
  kind: LocalEntityKind,
  items: readonly T[]
): Promise<{ inserted: number; updated: number }> {
  const now = new Date().toISOString();
  return upsertEntityPayloads(
    kind,
    items.map((item) => ({
      entityId: resolveEntityId(kind, item),
      payload: JSON.stringify(item),
      updatedAt: now,
    }))
  );
}

export async function readLocalPreference<T>(
  userId: string,
  key: string
): Promise<T | null> {
  const payload = await readPreferencePayload(userId, key);
  return payload === null ? null : parsePayload<T>(payload);
}

export async function writeLocalPreference(
  userId: string,
  key: string,
  payload: unknown
): Promise<void> {
  await writePreferencePayload(userId, key, JSON.stringify(payload), new Date().toISOString());
}

export async function listLocalPreferences(
  userId: string
): Promise<Record<string, unknown>> {
  const rows = await listPreferencePayloads(userId);

  return rows.reduce<Record<string, unknown>>((acc, row) => {
    const parsed = parsePayload<unknown>(row.payload);
    if (parsed !== null) acc[row.preference_key] = parsed;
    return acc;
  }, {});
}
