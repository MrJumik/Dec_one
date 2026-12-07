import type { QueryResultRow } from "pg";

import { isPostgresBackend } from "@/lib/local-db/backend";
import { getPostgresPool } from "@/lib/local-db/postgres";
import type {
  AnalyticsDimensionKind,
  AnalyticsEvent,
  AnalyticsMetadata,
  AnalyticsSubjectSnapshot,
  CandidateAnalyticsSnapshot,
  NewAnalyticsEvent,
  PositionAnalyticsSnapshot,
} from "@/features/analytics/types/analytics.types";
import { nullableString, stableDedupeKey } from "@/features/analytics/utils/analytics-values";

interface AnalyticsEventRow extends QueryResultRow {
  id: string;
  entity_kind: AnalyticsEvent["entityKind"];
  entity_id: string;
  occurred_at: string;
  recorded_at: string;
  event_type: AnalyticsEvent["eventType"];
  actor_user_id: string | null;
  actor_name: string | null;
  effective_user_id: string | null;
  impersonation_session_id: string | null;
  from_stage: string | null;
  to_stage: string | null;
  from_owner_user_id: string | null;
  to_owner_user_id: string | null;
  from_base: string | null;
  to_base: string | null;
  from_department_id: string | null;
  to_department_id: string | null;
  vacancy_id: string | null;
  department_id: string | null;
  seniority_id: string | null;
  source_id: string | null;
  rejection_reason_id: string | null;
  reason: string | null;
  dedupe_key: string;
  metadata: AnalyticsMetadata | string;
  subject_snapshot?: unknown;
}

interface CandidateAnalyticsRow extends QueryResultRow {
  candidate_id: string;
  vacancy_id: string | null;
  department_id: string | null;
  seniority_id: string | null;
  source_id: string | null;
  owner_user_id: string | null;
  rejection_reason_id: string | null;
  first_contact_at: string | null;
  offer_sent_at: string | null;
  offer_accepted_at: string | null;
  hired_at: string | null;
  base: string;
  stage: string;
  updated_at: string;
}

interface PositionAnalyticsRow extends QueryResultRow {
  position_id: string;
  opened_at: string | null;
  closed_at: string | null;
  filled_at: string | null;
  department_id: string | null;
  owner_user_id: string | null;
  hiring_manager_user_id: string | null;
  status: string;
  updated_at: string;
}

interface DimensionRow extends QueryResultRow {
  id: string;
  label_key: string;
  is_active: boolean;
  sort_order: number;
}

function asMetadata(value: AnalyticsEventRow["metadata"]): AnalyticsMetadata {
  if (typeof value !== "string") return value;

  try {
    const parsed: unknown = JSON.parse(value);
    return parsed && typeof parsed === "object" && !Array.isArray(parsed)
      ? (parsed as AnalyticsMetadata)
      : {};
  } catch {
    return {};
  }
}

function asSubjectSnapshot(value: unknown): AnalyticsSubjectSnapshot | null {
  let record: Record<string, unknown> | null = null;

  if (typeof value === "string") {
    try {
      const parsed: unknown = JSON.parse(value);
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
        record = parsed as Record<string, unknown>;
      }
    } catch {
      return null;
    }
  } else if (value && typeof value === "object" && !Array.isArray(value)) {
    record = value as Record<string, unknown>;
  }

  if (!record) return null;

  return {
    recruiterId: nullableString(record.recruiterId),
    recruiterName: nullableString(record.recruiterName),
    departmentId: nullableString(record.departmentId),
    vacancyId: nullableString(record.vacancyId),
    base: nullableString(record.base),
    seniorityId: nullableString(record.seniorityId),
    sourceId: nullableString(record.sourceId),
    rejectionReasonId: nullableString(record.rejectionReasonId),
    stage: nullableString(record.stage),
  };
}

function rowToEvent(row: AnalyticsEventRow): AnalyticsEvent {
  return {
    id: row.id,
    entityKind: row.entity_kind,
    entityId: row.entity_id,
    occurredAt: row.occurred_at,
    recordedAt: row.recorded_at,
    eventType: row.event_type,
    actorUserId: row.actor_user_id,
    actorName: row.actor_name,
    effectiveUserId: row.effective_user_id,
    impersonationSessionId: row.impersonation_session_id,
    fromStage: row.from_stage,
    toStage: row.to_stage,
    fromOwnerUserId: row.from_owner_user_id,
    toOwnerUserId: row.to_owner_user_id,
    fromBase: row.from_base,
    toBase: row.to_base,
    fromDepartmentId: row.from_department_id,
    toDepartmentId: row.to_department_id,
    vacancyId: row.vacancy_id,
    departmentId: row.department_id,
    seniorityId: row.seniority_id,
    sourceId: row.source_id,
    rejectionReasonId: row.rejection_reason_id,
    reason: row.reason,
    dedupeKey: row.dedupe_key,
    metadata: asMetadata(row.metadata),
    subject_snapshot: asSubjectSnapshot(row.subject_snapshot),
  };
}

function rowToCandidateSnapshot(row: CandidateAnalyticsRow): CandidateAnalyticsSnapshot {
  return {
    candidateId: row.candidate_id,
    vacancyId: row.vacancy_id,
    departmentId: row.department_id,
    seniorityId: row.seniority_id,
    sourceId: row.source_id,
    ownerUserId: row.owner_user_id,
    rejectionReasonId: row.rejection_reason_id,
    firstContactAt: row.first_contact_at,
    offerSentAt: row.offer_sent_at,
    offerAcceptedAt: row.offer_accepted_at,
    hiredAt: row.hired_at,
    base: row.base,
    stage: row.stage,
    updatedAt: row.updated_at,
  };
}

function rowToPositionSnapshot(row: PositionAnalyticsRow): PositionAnalyticsSnapshot {
  return {
    positionId: row.position_id,
    openedAt: row.opened_at,
    closedAt: row.closed_at,
    filledAt: row.filled_at,
    departmentId: row.department_id,
    ownerUserId: row.owner_user_id,
    hiringManagerUserId: row.hiring_manager_user_id,
    status: row.status,
    updatedAt: row.updated_at,
  };
}

/** Analytics is PostgreSQL-only; other drivers keep their existing behaviour. */
export function isAnalyticsPersistenceEnabled(): boolean {
  return isPostgresBackend();
}

function buildDedupeKey(event: NewAnalyticsEvent): string {
  return stableDedupeKey(event);
}

export async function insertAnalyticsEvents(events: readonly NewAnalyticsEvent[]): Promise<void> {
  if (!isAnalyticsPersistenceEnabled() || events.length === 0) return;

  const pool = getPostgresPool();
  for (const event of events) {
    await pool.query(
      `INSERT INTO analytics_events (
        id, entity_kind, entity_id, occurred_at, recorded_at, event_type,
        actor_user_id, actor_name, effective_user_id, impersonation_session_id,
        from_stage, to_stage, from_owner_user_id, to_owner_user_id,
        from_base, to_base, from_department_id, to_department_id,
        vacancy_id, department_id, seniority_id, source_id,
        rejection_reason_id, reason, dedupe_key, metadata, subject_snapshot
      ) VALUES (
        $1, $2, $3, $4, $5, $6, $7, $8, $9, $10,
        $11, $12, $13, $14, $15, $16, $17, $18,
        $19, $20, $21, $22, $23, $24, $25, $26, $27
      )
      ON CONFLICT (dedupe_key) DO NOTHING`,
      [
        event.id ?? crypto.randomUUID(),
        event.entityKind,
        event.entityId,
        event.occurredAt,
        event.recordedAt ?? new Date().toISOString(),
        event.eventType,
        event.actorUserId,
        event.actorName,
        event.effectiveUserId,
        event.impersonationSessionId,
        event.fromStage,
        event.toStage,
        event.fromOwnerUserId,
        event.toOwnerUserId,
        event.fromBase,
        event.toBase,
        event.fromDepartmentId,
        event.toDepartmentId,
        event.vacancyId,
        event.departmentId,
        event.seniorityId,
        event.sourceId,
        event.rejectionReasonId,
        event.reason,
        event.dedupeKey ?? buildDedupeKey(event),
        JSON.stringify(event.metadata ?? {}),
        event.subject_snapshot ? JSON.stringify(event.subject_snapshot) : null,
      ]
    );
  }
}

export async function upsertCandidateAnalytics(
  snapshot: CandidateAnalyticsSnapshot
): Promise<void> {
  if (!isAnalyticsPersistenceEnabled()) return;

  await getPostgresPool().query(
    `INSERT INTO candidate_analytics (
      candidate_id, vacancy_id, department_id, seniority_id, source_id,
      owner_user_id, rejection_reason_id, first_contact_at, offer_sent_at,
      offer_accepted_at, hired_at, base, stage, updated_at
    ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)
    ON CONFLICT (candidate_id) DO UPDATE SET
      vacancy_id = excluded.vacancy_id,
      department_id = excluded.department_id,
      seniority_id = excluded.seniority_id,
      source_id = excluded.source_id,
      owner_user_id = excluded.owner_user_id,
      rejection_reason_id = excluded.rejection_reason_id,
      first_contact_at = excluded.first_contact_at,
      offer_sent_at = excluded.offer_sent_at,
      offer_accepted_at = excluded.offer_accepted_at,
      hired_at = excluded.hired_at,
      base = excluded.base,
      stage = excluded.stage,
      updated_at = excluded.updated_at`,
    [
      snapshot.candidateId,
      snapshot.vacancyId,
      snapshot.departmentId,
      snapshot.seniorityId,
      snapshot.sourceId,
      snapshot.ownerUserId,
      snapshot.rejectionReasonId,
      snapshot.firstContactAt,
      snapshot.offerSentAt,
      snapshot.offerAcceptedAt,
      snapshot.hiredAt,
      snapshot.base,
      snapshot.stage,
      snapshot.updatedAt,
    ]
  );
}

export async function upsertPositionAnalytics(
  snapshot: PositionAnalyticsSnapshot
): Promise<void> {
  if (!isAnalyticsPersistenceEnabled()) return;

  await getPostgresPool().query(
    `INSERT INTO position_analytics (
      position_id, opened_at, closed_at, filled_at, department_id,
      owner_user_id, hiring_manager_user_id, status, updated_at
    ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
    ON CONFLICT (position_id) DO UPDATE SET
      opened_at = excluded.opened_at,
      closed_at = excluded.closed_at,
      filled_at = excluded.filled_at,
      department_id = excluded.department_id,
      owner_user_id = excluded.owner_user_id,
      hiring_manager_user_id = excluded.hiring_manager_user_id,
      status = excluded.status,
      updated_at = excluded.updated_at`,
    [
      snapshot.positionId,
      snapshot.openedAt,
      snapshot.closedAt,
      snapshot.filledAt,
      snapshot.departmentId,
      snapshot.ownerUserId,
      snapshot.hiringManagerUserId,
      snapshot.status,
      snapshot.updatedAt,
    ]
  );
}

export interface AnalyticsEventFilter {
  from?: string;
  to?: string;
  eventTypes?: readonly AnalyticsEvent["eventType"][];
  entityKind?: AnalyticsEvent["entityKind"];
  entityId?: string;
  vacancyId?: string;
  departmentId?: string;
  effectiveUserId?: string;
}

export async function listAnalyticsEvents(
  filter: AnalyticsEventFilter = {}
): Promise<AnalyticsEvent[]> {
  if (!isAnalyticsPersistenceEnabled()) return [];

  const clauses: string[] = [];
  const values: unknown[] = [];

  function add(expression: string, value: unknown): void {
    values.push(value);
    clauses.push(expression.replace("$?", `$${values.length}`));
  }

  if (filter.from) add("occurred_at >= $?", filter.from);
  if (filter.to) add("occurred_at <= $?", filter.to);
  if (filter.eventTypes?.length) {
    add(`event_type = ANY($?::text[])`, [...filter.eventTypes]);
  }
  if (filter.entityKind) add("entity_kind = $?", filter.entityKind);
  if (filter.entityId) add("entity_id = $?", filter.entityId);
  if (filter.vacancyId) add("vacancy_id = $?", filter.vacancyId);
  if (filter.departmentId) add("department_id = $?", filter.departmentId);
  if (filter.effectiveUserId) add("effective_user_id = $?", filter.effectiveUserId);

  const where = clauses.length ? `WHERE ${clauses.join(" AND ")}` : "";
  const result = await getPostgresPool().query<AnalyticsEventRow>(
    `SELECT * FROM analytics_events ${where} ORDER BY occurred_at ASC, recorded_at ASC, id ASC`,
    values
  );

  return result.rows.map(rowToEvent);
}

export async function listCandidateAnalytics(
  filter: { from?: string; to?: string } = {}
): Promise<CandidateAnalyticsSnapshot[]> {
  if (!isAnalyticsPersistenceEnabled()) return [];

  const clauses: string[] = [];
  const values: unknown[] = [];
  if (filter.from) {
    values.push(filter.from);
    clauses.push(`updated_at >= $${values.length}`);
  }
  if (filter.to) {
    values.push(filter.to);
    clauses.push(`updated_at <= $${values.length}`);
  }
  const where = clauses.length ? `WHERE ${clauses.join(" AND ")}` : "";
  const result = await getPostgresPool().query<CandidateAnalyticsRow>(
    `SELECT * FROM candidate_analytics ${where} ORDER BY candidate_id`,
    values
  );

  return result.rows.map(rowToCandidateSnapshot);
}

export async function listPositionAnalytics(): Promise<PositionAnalyticsSnapshot[]> {
  if (!isAnalyticsPersistenceEnabled()) return [];

  const result = await getPostgresPool().query<PositionAnalyticsRow>(
    "SELECT * FROM position_analytics ORDER BY position_id"
  );
  return result.rows.map(rowToPositionSnapshot);
}

export interface AnalyticsDimensionOption {
  id: string;
  labelKey: string;
  isActive: boolean;
  sortOrder: number;
}

export async function listAnalyticsDimensions(
  kind: AnalyticsDimensionKind
): Promise<AnalyticsDimensionOption[]> {
  if (!isAnalyticsPersistenceEnabled()) return [];

  const result = await getPostgresPool().query<DimensionRow>(
    `SELECT id, label_key, is_active, sort_order
     FROM analytics_dimensions
     WHERE kind = $1
     ORDER BY sort_order, id`,
    [kind]
  );

  return result.rows.map((row) => ({
    id: row.id,
    labelKey: row.label_key,
    isActive: row.is_active,
    sortOrder: row.sort_order,
  }));
}
