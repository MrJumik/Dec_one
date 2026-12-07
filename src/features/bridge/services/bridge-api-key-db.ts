import { createHash, randomBytes, randomUUID } from "node:crypto";

import {
  BRIDGE_API_SCOPES,
  type BridgeApiKeyRecord,
  type BridgeApiScope,
  isBridgeApiScope,
} from "@/features/bridge/types/bridge.types";
import { getPostgresPool } from "@/lib/local-db/postgres";

interface BridgeApiKeyRow {
  id: string;
  name: string;
  key_prefix: string;
  user_id: string;
  scopes: string;
  status: string;
  created_at: string;
  created_by: string;
  expires_at: string | null;
  revoked_at: string | null;
  last_used_at: string | null;
}

function hashKey(rawKey: string): string {
  return createHash("sha256").update(rawKey, "utf8").digest("hex");
}

function parseScopes(value: string): BridgeApiScope[] {
  try {
    const parsed: unknown = JSON.parse(value);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(isBridgeApiScope);
  } catch {
    return [];
  }
}

function rowToRecord(row: BridgeApiKeyRow): BridgeApiKeyRecord {
  return {
    id: row.id,
    name: row.name,
    keyPrefix: row.key_prefix,
    userId: row.user_id,
    scopes: parseScopes(row.scopes),
    status: row.status === "revoked" ? "revoked" : "active",
    createdAt: row.created_at,
    createdBy: row.created_by,
    expiresAt: row.expires_at,
    revokedAt: row.revoked_at,
    lastUsedAt: row.last_used_at,
  };
}

export interface CreateBridgeApiKeyInput {
  userId: string;
  scopes: readonly BridgeApiScope[];
  name?: string;
  createdBy: string;
  expiresAt?: string | null;
}

/**
 * Creates a bridge credential. The raw key is returned only from this function;
 * the database stores the SHA-256 hash and a short lookup prefix.
 */
export async function createBridgeApiKey(
  input: CreateBridgeApiKeyInput
): Promise<{ key: BridgeApiKeyRecord; rawKey: string }> {
  const uniqueScopes = [...new Set(input.scopes)];
  if (uniqueScopes.length === 0) {
    throw new Error("At least one bridge scope is required.");
  }
  if (uniqueScopes.some((scope) => !BRIDGE_API_SCOPES.includes(scope))) {
    throw new Error("Unknown bridge scope.");
  }

  const rawKey = `d1b_${randomBytes(32).toString("base64url")}`;
  const id = randomUUID();
  const now = new Date().toISOString();

  await getPostgresPool().query(
    `INSERT INTO bridge_api_keys (
       id, name, key_prefix, key_hash, user_id, scopes, status,
       created_at, created_by, expires_at, revoked_at, last_used_at
     ) VALUES ($1, $2, $3, $4, $5, $6, 'active', $7, $8, $9, NULL, NULL)`,
    [
      id,
      (input.name ?? "").trim(),
      rawKey.slice(0, 12),
      hashKey(rawKey),
      input.userId,
      JSON.stringify(uniqueScopes),
      now,
      input.createdBy,
      input.expiresAt ?? null,
    ]
  );

  const record: BridgeApiKeyRecord = {
    id,
    name: (input.name ?? "").trim(),
    keyPrefix: rawKey.slice(0, 12),
    userId: input.userId,
    scopes: uniqueScopes,
    status: "active",
    createdAt: now,
    createdBy: input.createdBy,
    expiresAt: input.expiresAt ?? null,
    revokedAt: null,
    lastUsedAt: null,
  };

  return { key: record, rawKey };
}

/** Looks up an active key by hash and records usage. Never returns the hash. */
export async function resolveBridgeApiKey(
  rawKey: string
): Promise<BridgeApiKeyRecord | null> {
  const now = new Date().toISOString();
  const result = await getPostgresPool().query<BridgeApiKeyRow>(
    `UPDATE bridge_api_keys
        SET last_used_at = $2
      WHERE key_hash = $1
        AND status = 'active'
        AND revoked_at IS NULL
        AND (expires_at IS NULL OR expires_at > $2)
      RETURNING id, name, key_prefix, user_id, scopes, status,
                created_at, created_by, expires_at, revoked_at, last_used_at`,
    [hashKey(rawKey), now]
  );

  const row = result.rows[0];
  return row ? rowToRecord(row) : null;
}

/** Reads one credential for ownership checks. Hashes are never selected. */
export async function getBridgeApiKey(id: string): Promise<BridgeApiKeyRecord | null> {
  const result = await getPostgresPool().query<BridgeApiKeyRow>(
    `SELECT id, name, key_prefix, user_id, scopes, status,
            created_at, created_by, expires_at, revoked_at, last_used_at
       FROM bridge_api_keys
      WHERE id = $1`,
    [id]
  );

  const row = result.rows[0];
  return row ? rowToRecord(row) : null;
}

/** Lists credentials for the admin UI. Hashes are never selected or returned. */
export async function listBridgeApiKeys(): Promise<BridgeApiKeyRecord[]> {
  const result = await getPostgresPool().query<BridgeApiKeyRow>(
    `SELECT id, name, key_prefix, user_id, scopes, status,
            created_at, created_by, expires_at, revoked_at, last_used_at
       FROM bridge_api_keys
      ORDER BY created_at DESC`
  );

  return result.rows.map(rowToRecord);
}

export async function revokeBridgeApiKey(id: string): Promise<boolean> {
  const result = await getPostgresPool().query(
    `UPDATE bridge_api_keys
        SET status = 'revoked', revoked_at = $2
      WHERE id = $1 AND revoked_at IS NULL`,
    [id, new Date().toISOString()]
  );

  return (result.rowCount ?? 0) > 0;
}
