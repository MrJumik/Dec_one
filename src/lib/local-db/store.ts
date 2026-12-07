import type { QueryResultRow } from "pg";

import { isPostgresBackend } from "@/lib/local-db/backend";
import { getLocalDatabase } from "@/lib/local-db/database";
import type { LocalEntityKind } from "@/lib/local-db/entity-kinds";
import { getPostgresPool, withPostgresClient } from "@/lib/local-db/postgres";

/**
 * Server-only data-access boundary. Business logic stays in the domain modules;
 * this file only translates the same row shapes to SQLite or PostgreSQL.
 */

export interface CandidateRow {
  id: string;
  payload: string;
}

export interface InteractionRow {
  id: string;
  candidate_id: string;
  created_at: string;
  payload: string;
}

export interface EntityRow {
  kind: string;
  entity_id: string;
  payload: string;
}

export interface PreferenceRow {
  preference_key: string;
  payload: string;
}

export interface EntityWrite {
  entityId: string;
  payload: string;
  updatedAt: string;
}

export interface CandidateWrite {
  id: string;
  base: string;
  phone: string;
  email: string;
  fullName: string;
  stage: string;
  createdAt: string;
  archived: boolean;
  payload: string;
  updatedAt: string;
}

function queryRows<Row extends QueryResultRow>(
  text: string,
  values: readonly unknown[] = []
): Promise<Row[]> {
  return getPostgresPool()
    .query<Row>(text, values as never[])
    .then((result) => result.rows);
}

// ---------------------------------------------------------------------------
// app_entities
// ---------------------------------------------------------------------------

export async function listEntityPayloads(kind: LocalEntityKind): Promise<EntityRow[]> {
  if (!isPostgresBackend()) {
    return getLocalDatabase()
      .prepare("SELECT entity_id, payload FROM app_entities WHERE kind = ? ORDER BY entity_id")
      .all(kind) as unknown as EntityRow[];
  }

  return queryRows<EntityRow>(
    "SELECT entity_id, payload FROM app_entities WHERE kind = $1 ORDER BY entity_id",
    [kind]
  );
}

/** Deletes every persisted payload of one kind, without touching other kinds. */
export async function deleteEntityPayloads(kind: LocalEntityKind): Promise<number> {
  if (!isPostgresBackend()) {
    return Number(getLocalDatabase().prepare("DELETE FROM app_entities WHERE kind = ?").run(kind).changes);
  }

  const result = await getPostgresPool().query("DELETE FROM app_entities WHERE kind = $1", [kind]);
  return result.rowCount ?? 0;
}

export async function upsertEntityPayloads(
  kind: LocalEntityKind,
  entries: readonly EntityWrite[]
): Promise<{ inserted: number; updated: number }> {
  if (!isPostgresBackend()) {
    const database = getLocalDatabase();
    const find = database.prepare(
      "SELECT 1 FROM app_entities WHERE kind = ? AND entity_id = ? LIMIT 1"
    );
    const upsert = database.prepare(`
      INSERT INTO app_entities (kind, entity_id, payload, updated_at)
      VALUES (?, ?, ?, ?)
      ON CONFLICT(kind, entity_id) DO UPDATE SET
        payload = excluded.payload,
        updated_at = excluded.updated_at
    `);

    let inserted = 0;
    let updated = 0;
    database.exec("BEGIN IMMEDIATE");
    try {
      for (const entry of entries) {
        if (find.get(kind, entry.entityId)) updated += 1;
        else inserted += 1;
        upsert.run(kind, entry.entityId, entry.payload, entry.updatedAt);
      }
      database.exec("COMMIT");
    } catch (error) {
      database.exec("ROLLBACK");
      throw error;
    }
    return { inserted, updated };
  }

  return withPostgresClient(async (client) => {
    await client.query("BEGIN");
    try {
      let inserted = 0;
      let updated = 0;
      for (const entry of entries) {
        const existing = await client.query(
          "SELECT 1 FROM app_entities WHERE kind = $1 AND entity_id = $2 LIMIT 1",
          [kind, entry.entityId]
        );
        await client.query(
          `INSERT INTO app_entities (kind, entity_id, payload, updated_at)
           VALUES ($1, $2, $3, $4)
           ON CONFLICT (kind, entity_id) DO UPDATE SET
             payload = excluded.payload,
             updated_at = excluded.updated_at`,
          [kind, entry.entityId, entry.payload, entry.updatedAt]
        );
        if (existing.rowCount && existing.rowCount > 0) updated += 1;
        else inserted += 1;
      }
      await client.query("COMMIT");
      return { inserted, updated };
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    }
  });
}

// ---------------------------------------------------------------------------
// user_preferences
// ---------------------------------------------------------------------------

export async function readPreferencePayload(
  userId: string,
  key: string
): Promise<string | null> {
  if (!isPostgresBackend()) {
    const row = getLocalDatabase()
      .prepare(
        "SELECT payload FROM user_preferences WHERE user_id = ? AND preference_key = ? LIMIT 1"
      )
      .get(userId, key) as PreferenceRow | undefined;
    return row?.payload ?? null;
  }

  const rows = await queryRows<PreferenceRow>(
    "SELECT payload FROM user_preferences WHERE user_id = $1 AND preference_key = $2 LIMIT 1",
    [userId, key]
  );
  return rows[0]?.payload ?? null;
}

export async function writePreferencePayload(
  userId: string,
  key: string,
  payload: string,
  updatedAt: string
): Promise<void> {
  if (!isPostgresBackend()) {
    getLocalDatabase()
      .prepare(`
        INSERT INTO user_preferences (user_id, preference_key, payload, updated_at)
        VALUES (?, ?, ?, ?)
        ON CONFLICT(user_id, preference_key) DO UPDATE SET
          payload = excluded.payload,
          updated_at = excluded.updated_at
      `)
      .run(userId, key, payload, updatedAt);
    return;
  }

  await getPostgresPool().query(
    `INSERT INTO user_preferences (user_id, preference_key, payload, updated_at)
     VALUES ($1, $2, $3, $4)
     ON CONFLICT (user_id, preference_key) DO UPDATE SET
       payload = excluded.payload,
       updated_at = excluded.updated_at`,
    [userId, key, payload, updatedAt]
  );
}

export async function listPreferencePayloads(
  userId: string
): Promise<PreferenceRow[]> {
  if (!isPostgresBackend()) {
    return getLocalDatabase()
      .prepare(
        "SELECT preference_key, payload FROM user_preferences WHERE user_id = ?"
      )
      .all(userId) as unknown as PreferenceRow[];
  }

  return queryRows<PreferenceRow>(
    "SELECT preference_key, payload FROM user_preferences WHERE user_id = $1",
    [userId]
  );
}

// ---------------------------------------------------------------------------
// candidates + interactions
// ---------------------------------------------------------------------------

export async function listCandidateRows(
  includeArchived: boolean
): Promise<CandidateRow[]> {
  if (!isPostgresBackend()) {
    const statement = includeArchived
      ? "SELECT id, payload FROM candidates ORDER BY created_at DESC"
      : "SELECT id, payload FROM candidates WHERE archived = 0 ORDER BY created_at DESC";
    return getLocalDatabase().prepare(statement).all() as unknown as CandidateRow[];
  }

  return queryRows<CandidateRow>(
    includeArchived
      ? "SELECT id, payload FROM candidates ORDER BY created_at DESC"
      : "SELECT id, payload FROM candidates WHERE archived = 0 ORDER BY created_at DESC"
  );
}

export async function getCandidateRow(id: string): Promise<CandidateRow | null> {
  if (!isPostgresBackend()) {
    return (
      (getLocalDatabase()
        .prepare("SELECT id, payload FROM candidates WHERE id = ?")
        .get(id) as CandidateRow | undefined) ?? null
    );
  }

  const rows = await queryRows<CandidateRow>(
    "SELECT id, payload FROM candidates WHERE id = $1",
    [id]
  );
  return rows[0] ?? null;
}

export async function upsertCandidateRow(candidate: CandidateWrite): Promise<void> {
  if (!isPostgresBackend()) {
    getLocalDatabase()
      .prepare(
        `INSERT INTO candidates (
          id, base, phone, email, full_name, stage, created_at, archived, payload, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(id) DO UPDATE SET
          base = excluded.base,
          phone = excluded.phone,
          email = excluded.email,
          full_name = excluded.full_name,
          stage = excluded.stage,
          created_at = excluded.created_at,
          archived = excluded.archived,
          payload = excluded.payload,
          updated_at = excluded.updated_at`
      )
      .run(
        candidate.id,
        candidate.base,
        candidate.phone,
        candidate.email,
        candidate.fullName,
        candidate.stage,
        candidate.createdAt,
        candidate.archived ? 1 : 0,
        candidate.payload,
        candidate.updatedAt
      );
    return;
  }

  await getPostgresPool().query(
    `INSERT INTO candidates (
      id, base, phone, email, full_name, stage, created_at, archived, payload, updated_at
    ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
    ON CONFLICT (id) DO UPDATE SET
      base = excluded.base,
      phone = excluded.phone,
      email = excluded.email,
      full_name = excluded.full_name,
      stage = excluded.stage,
      created_at = excluded.created_at,
      archived = excluded.archived,
      payload = excluded.payload,
      updated_at = excluded.updated_at`,
    [
      candidate.id,
      candidate.base,
      candidate.phone,
      candidate.email,
      candidate.fullName,
      candidate.stage,
      candidate.createdAt,
      candidate.archived ? 1 : 0,
      candidate.payload,
      candidate.updatedAt,
    ]
  );
}

export async function deleteCandidateRow(id: string): Promise<boolean> {
  if (!isPostgresBackend()) {
    return (
      getLocalDatabase().prepare("DELETE FROM candidates WHERE id = ?").run(id).changes > 0
    );
  }

  const result = await getPostgresPool().query(
    "DELETE FROM candidates WHERE id = $1",
    [id]
  );
  return (result.rowCount ?? 0) > 0;
}

export async function listInteractionPayloads(
  candidateId: string
): Promise<InteractionRow[]> {
  if (!isPostgresBackend()) {
    return getLocalDatabase()
      .prepare(
        `SELECT id, candidate_id, created_at, payload
         FROM candidate_interactions
         WHERE candidate_id = ?
         ORDER BY created_at DESC`
      )
      .all(candidateId) as unknown as InteractionRow[];
  }

  return queryRows<InteractionRow>(
    `SELECT id, candidate_id, created_at, payload
     FROM candidate_interactions
     WHERE candidate_id = $1
     ORDER BY created_at DESC`,
    [candidateId]
  );
}

export async function insertInteractionRow(row: InteractionRow): Promise<void> {
  if (!isPostgresBackend()) {
    getLocalDatabase()
      .prepare(
        `INSERT OR IGNORE INTO candidate_interactions (id, candidate_id, created_at, payload)
         VALUES (?, ?, ?, ?)`
      )
      .run(row.id, row.candidate_id, row.created_at, row.payload);
    return;
  }

  await getPostgresPool().query(
    `INSERT INTO candidate_interactions (id, candidate_id, created_at, payload)
     VALUES ($1, $2, $3, $4)
     ON CONFLICT (id) DO NOTHING`,
    [row.id, row.candidate_id, row.created_at, row.payload]
  );
}

export async function countCandidateRows(): Promise<number> {
  if (!isPostgresBackend()) {
    return (
      (
        getLocalDatabase()
          .prepare("SELECT COUNT(*) AS count FROM candidates")
          .get() as { count: number } | undefined
      )?.count ?? 0
    );
  }

  const rows = await queryRows<{ count: string }>(
    "SELECT COUNT(*)::text AS count FROM candidates"
  );
  return Number(rows[0]?.count ?? 0);
}

// ---------------------------------------------------------------------------
// user_base_access / user_credentials
// ---------------------------------------------------------------------------

export async function readBaseAccessValue(userId: string): Promise<string | null | undefined> {
  if (!isPostgresBackend()) {
    const row = getLocalDatabase()
      .prepare("SELECT allowed_base_ids FROM user_base_access WHERE user_id = ?")
      .get(userId) as { allowed_base_ids: string | null } | undefined;
    return row?.allowed_base_ids;
  }

  const rows = await queryRows<{ allowed_base_ids: string | null }>(
    "SELECT allowed_base_ids FROM user_base_access WHERE user_id = $1",
    [userId]
  );
  return rows.length === 0 ? undefined : (rows[0].allowed_base_ids ?? null);
}

export async function writeBaseAccessValue(
  userId: string,
  encoded: string | null,
  updatedAt: string
): Promise<void> {
  if (!isPostgresBackend()) {
    getLocalDatabase()
      .prepare(
        `INSERT INTO user_base_access (user_id, allowed_base_ids, updated_at)
         VALUES (?, ?, ?)
         ON CONFLICT(user_id) DO UPDATE SET
           allowed_base_ids = excluded.allowed_base_ids,
           updated_at = excluded.updated_at`
      )
      .run(userId, encoded, updatedAt);
    return;
  }

  await getPostgresPool().query(
    `INSERT INTO user_base_access (user_id, allowed_base_ids, updated_at)
     VALUES ($1, $2, $3)
     ON CONFLICT (user_id) DO UPDATE SET
       allowed_base_ids = excluded.allowed_base_ids,
       updated_at = excluded.updated_at`,
    [userId, encoded, updatedAt]
  );
}

export async function readCredentialHash(userId: string): Promise<string | null> {
  if (!isPostgresBackend()) {
    const row = getLocalDatabase()
      .prepare("SELECT password_hash FROM user_credentials WHERE user_id = ?")
      .get(userId) as { password_hash: string } | undefined;
    return row?.password_hash ?? null;
  }

  const rows = await queryRows<{ password_hash: string }>(
    "SELECT password_hash FROM user_credentials WHERE user_id = $1",
    [userId]
  );
  return rows[0]?.password_hash ?? null;
}

export async function writeCredentialHash(
  userId: string,
  passwordHash: string,
  updatedAt: string
): Promise<void> {
  if (!isPostgresBackend()) {
    getLocalDatabase()
      .prepare(`
        INSERT INTO user_credentials (user_id, password_hash, updated_at)
        VALUES (?, ?, ?)
        ON CONFLICT(user_id) DO UPDATE SET
          password_hash = excluded.password_hash,
          updated_at = excluded.updated_at
      `)
      .run(userId, passwordHash, updatedAt);
    return;
  }

  await getPostgresPool().query(
    `INSERT INTO user_credentials (user_id, password_hash, updated_at)
     VALUES ($1, $2, $3)
     ON CONFLICT (user_id) DO UPDATE SET
       password_hash = excluded.password_hash,
       updated_at = excluded.updated_at`,
    [userId, passwordHash, updatedAt]
  );
}
