import { randomUUID } from "node:crypto";

import type {
  ImpersonationSessionMeta,
  Role,
} from "@/features/auth/types/auth.types";
import { getPostgresPool } from "@/lib/local-db/postgres";

export interface ServerImpersonationRecord extends ImpersonationSessionMeta {
  revokedAt?: string;
  createdAt: string;
}

export type ServerAuditAction =
  | "impersonation_started"
  | "impersonation_exited"
  | "impersonation_expired"
  | "impersonation_denied";

export interface ServerAuditEvent {
  id: string;
  createdAt: string;
  action: ServerAuditAction;
  actorId: string;
  actorName: string;
  actorRole: Role;
  targetId: string | null;
  targetName: string | null;
  metadata: Record<string, unknown>;
}

interface ImpersonationSessionRow {
  id: string;
  actor_user_id: string;
  actor_name: string;
  actor_role: string;
  target_user_id: string;
  target_name: string;
  target_role: string;
  target_email: string | null;
  target_initials: string | null;
  target_avatar_color: string | null;
  reason: string | null;
  created_at: string;
  expires_at: string;
  revoked_at: string | null;
}

interface AuditEventRow {
  id: string;
  created_at: string;
  action: string;
  actor_user_id: string;
  actor_name: string;
  actor_role: string;
  target_user_id: string | null;
  target_name: string | null;
  metadata: Record<string, unknown> | null;
}

const AUDIT_ACTIONS = new Set<ServerAuditAction>([
  "impersonation_started",
  "impersonation_exited",
  "impersonation_expired",
  "impersonation_denied",
]);

function asText(value: unknown, fallback = ""): string {
  return typeof value === "string" && value.length > 0 ? value : fallback;
}

function mapSessionRow(row: ImpersonationSessionRow): ServerImpersonationRecord {
  return {
    sessionId: row.id,
    actorId: row.actor_user_id,
    actorName: row.actor_name,
    actorRole: row.actor_role as Role,
    targetId: row.target_user_id,
    targetName: row.target_name,
    targetRole: row.target_role as Role,
    targetEmail: asText(row.target_email),
    targetInitials: asText(row.target_initials),
    targetAvatarColor: row.target_avatar_color ?? undefined,
    reason: row.reason ?? undefined,
    expiresAt: row.expires_at,
    createdAt: row.created_at,
    revokedAt: row.revoked_at ?? undefined,
  };
}

export async function createImpersonationSession(
  record: ServerImpersonationRecord
): Promise<void> {
  await getPostgresPool().query(
    `INSERT INTO impersonation_sessions (
      id, actor_user_id, actor_name, actor_role,
      target_user_id, target_name, target_role, target_email, target_initials,
      target_avatar_color, reason, created_at, expires_at, revoked_at
    ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)`,
    [
      record.sessionId,
      record.actorId,
      record.actorName,
      record.actorRole,
      record.targetId,
      record.targetName,
      record.targetRole,
      record.targetEmail,
      record.targetInitials,
      record.targetAvatarColor ?? null,
      record.reason ?? null,
      record.createdAt,
      record.expiresAt,
      record.revokedAt ?? null,
    ]
  );
}

export async function getImpersonationSession(
  sessionId: string
): Promise<ServerImpersonationRecord | null> {
  const result = await getPostgresPool().query<ImpersonationSessionRow>(
    "SELECT * FROM impersonation_sessions WHERE id = $1 LIMIT 1",
    [sessionId]
  );

  const row = result.rows[0];
  return row ? mapSessionRow(row) : null;
}

export async function saveExchangeToken(
  tokenId: string,
  sessionId: string,
  expiresAt: string
): Promise<void> {
  await getPostgresPool().query(
    `INSERT INTO impersonation_exchange_tokens (token_id, session_id, expires_at)
     VALUES ($1, $2, $3)`,
    [tokenId, sessionId, expiresAt]
  );
}

/** Atomically consumes a one-time exchange token inside PostgreSQL. */
export async function consumeExchangeToken(
  tokenId: string,
  sessionId: string
): Promise<string | null> {
  const result = await getPostgresPool().query<{ session_id: string }>(
    `WITH consumed AS (
       UPDATE impersonation_exchange_tokens
          SET consumed_at = $3
        WHERE token_id = $1
          AND session_id = $2
          AND consumed_at IS NULL
          AND expires_at > $3
       RETURNING session_id
     )
     SELECT session_id FROM consumed`,
    [tokenId, sessionId, new Date().toISOString()]
  );

  return result.rows[0]?.session_id ?? null;
}

export async function revokeImpersonationSession(
  sessionId: string,
  revokedAt: string
): Promise<ServerImpersonationRecord | null> {
  const result = await getPostgresPool().query<ImpersonationSessionRow>(
    `UPDATE impersonation_sessions
        SET revoked_at = $2
      WHERE id = $1
      RETURNING *`,
    [sessionId, revokedAt]
  );

  const row = result.rows[0];
  return row ? mapSessionRow(row) : null;
}

export async function recordServerAuditEvent(
  event: Omit<ServerAuditEvent, "id" | "createdAt">
): Promise<ServerAuditEvent> {
  const created: ServerAuditEvent = {
    ...event,
    id: randomUUID(),
    createdAt: new Date().toISOString(),
  };

  await getPostgresPool().query(
    `INSERT INTO access_audit_events (
      id, created_at, action, actor_user_id, actor_name, actor_role,
      target_user_id, target_name, metadata
    ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9::jsonb)`,
    [
      created.id,
      created.createdAt,
      created.action,
      created.actorId,
      created.actorName,
      created.actorRole,
      created.targetId,
      created.targetName,
      JSON.stringify(created.metadata),
    ]
  );

  return created;
}

export async function listServerAuditEvents(): Promise<ServerAuditEvent[]> {
  const result = await getPostgresPool().query<AuditEventRow>(
    `SELECT id, created_at, action, actor_user_id, actor_name, actor_role,
            target_user_id, target_name, metadata
       FROM access_audit_events
      ORDER BY created_at DESC
      LIMIT 200`
  );

  return result.rows.map((row) => ({
    id: row.id,
    createdAt: row.created_at,
    action: AUDIT_ACTIONS.has(row.action as ServerAuditAction)
      ? (row.action as ServerAuditAction)
      : "impersonation_denied",
    actorId: row.actor_user_id,
    actorName: row.actor_name,
    actorRole: row.actor_role as Role,
    targetId: row.target_user_id,
    targetName: row.target_name,
    metadata: row.metadata ?? {},
  }));
}
