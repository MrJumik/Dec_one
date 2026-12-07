import type { QueryResultRow } from "pg";

import { isPostgresBackend } from "@/lib/local-db/backend";
import { getPostgresPool } from "@/lib/local-db/postgres";
import type {
  CalendarQuery,
  CalendarSyncOperation,
  ExternalCalendar,
  ExternalPerson,
  GoogleCalendarConnection,
  Meeting,
  MeetingHistoryEntry,
  MeetingParticipant,
} from "@/features/calendar/types/calendar.types";

interface MeetingRow extends QueryResultRow {
  id: string;
  candidate_id: string | null;
  vacancy_id: string | null;
  vacancy_title: string | null;
  organizer_user_id: string;
  meeting_type: Meeting["meetingType"];
  status: Meeting["status"];
  starts_at: string;
  ends_at: string;
  duration_minutes: number;
  timezone: string;
  description: string | null;
  google_event_id: string | null;
  google_meet_url: string | null;
  created_by_user_id: string | null;
  updated_by_user_id: string | null;
  created_at: string;
  updated_at: string;
  confirmed_at: string | null;
  completed_at: string | null;
  cancelled_at: string | null;
  dedupe_key: string;
}

interface ParticipantRow extends QueryResultRow {
  id: string;
  meeting_id: string;
  participant_kind: MeetingParticipant["participantKind"];
  internal_user_id: string | null;
  external_person_id: string | null;
  email: string;
  display_name: string;
  role: MeetingParticipant["role"];
  response_status: MeetingParticipant["responseStatus"];
  availability_status: MeetingParticipant["availabilityStatus"];
  availability_checked_at: string | null;
  is_active: boolean;
  created_at: string;
  dedupe_key: string;
}

interface ExternalPersonRow extends QueryResultRow {
  id: string;
  display_name: string;
  email: string;
  email_key: string;
  notes: string | null;
  created_by_user_id: string | null;
  created_at: string;
  updated_at: string;
}

interface ExternalCalendarRow extends QueryResultRow {
  id: string;
  external_person_id: string;
  google_account_email: string;
  calendar_id: string;
  access_status: ExternalCalendar["accessStatus"];
  last_checked_at: string | null;
  connection_id: string | null;
  created_at: string;
  updated_at: string;
}

interface ConnectionRow extends QueryResultRow {
  id: string;
  owner_kind: GoogleCalendarConnection["ownerKind"];
  owner_user_id: string | null;
  external_person_id: string | null;
  google_account_email: string;
  calendar_id: string;
  scopes: string;
  token_expires_at: string | null;
  status: GoogleCalendarConnection["status"];
  last_error: string | null;
  connected_at: string;
  updated_at: string;
  dedupe_key: string;
}

interface HistoryRow extends QueryResultRow {
  id: string;
  meeting_id: string;
  action: MeetingHistoryEntry["action"];
  actor_user_id: string | null;
  actor_name: string | null;
  from_values: Record<string, unknown> | string;
  to_values: Record<string, unknown> | string;
  error: Record<string, unknown> | string | null;
  occurred_at: string;
  dedupe_key: string;
}

interface SyncRow extends QueryResultRow {
  id: string;
  meeting_id: string;
  operation_type: CalendarSyncOperation["operationType"];
  idempotency_key: string;
  provider_event_id: string | null;
  status: CalendarSyncOperation["status"];
  attempts: number;
  last_error: string | null;
  created_at: string;
  updated_at: string;
}

function jsonObject(value: Record<string, unknown> | string | null): Record<string, unknown> {
  if (value === null) return {};
  if (typeof value !== "string") return value;
  try {
    const parsed: unknown = JSON.parse(value);
    return parsed && typeof parsed === "object" && !Array.isArray(parsed)
      ? (parsed as Record<string, unknown>)
      : {};
  } catch {
    return {};
  }
}

function rowToMeeting(row: MeetingRow): Meeting {
  return {
    id: row.id,
    candidateId: row.candidate_id,
    vacancyId: row.vacancy_id,
    vacancyTitle: row.vacancy_title,
    organizerUserId: row.organizer_user_id,
    meetingType: row.meeting_type,
    status: row.status,
    startsAt: row.starts_at,
    endsAt: row.ends_at,
    durationMinutes: row.duration_minutes,
    timezone: row.timezone,
    description: row.description,
    googleEventId: row.google_event_id,
    googleMeetUrl: row.google_meet_url,
    createdByUserId: row.created_by_user_id,
    updatedByUserId: row.updated_by_user_id,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    confirmedAt: row.confirmed_at,
    completedAt: row.completed_at,
    cancelledAt: row.cancelled_at,
    dedupeKey: row.dedupe_key,
  };
}

function rowToParticipant(row: ParticipantRow): MeetingParticipant {
  return {
    id: row.id,
    meetingId: row.meeting_id,
    participantKind: row.participant_kind,
    internalUserId: row.internal_user_id,
    externalPersonId: row.external_person_id,
    email: row.email,
    displayName: row.display_name,
    role: row.role,
    responseStatus: row.response_status,
    availabilityStatus: row.availability_status,
    availabilityCheckedAt: row.availability_checked_at,
    isActive: row.is_active,
    createdAt: row.created_at,
    dedupeKey: row.dedupe_key,
  };
}

function rowToExternalPerson(row: ExternalPersonRow): ExternalPerson {
  return {
    id: row.id,
    displayName: row.display_name,
    email: row.email,
    emailKey: row.email_key,
    notes: row.notes,
    createdByUserId: row.created_by_user_id,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function rowToExternalCalendar(row: ExternalCalendarRow): ExternalCalendar {
  return {
    id: row.id,
    externalPersonId: row.external_person_id,
    googleAccountEmail: row.google_account_email,
    calendarId: row.calendar_id,
    accessStatus: row.access_status,
    lastCheckedAt: row.last_checked_at,
    connectionId: row.connection_id,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function rowToConnection(row: ConnectionRow): GoogleCalendarConnection {
  return {
    id: row.id,
    ownerKind: row.owner_kind,
    ownerUserId: row.owner_user_id,
    externalPersonId: row.external_person_id,
    googleAccountEmail: row.google_account_email,
    calendarId: row.calendar_id,
    scopes: row.scopes,
    tokenExpiresAt: row.token_expires_at,
    status: row.status,
    lastError: row.last_error,
    connectedAt: row.connected_at,
    updatedAt: row.updated_at,
    dedupeKey: row.dedupe_key,
  };
}

function rowToHistory(row: HistoryRow): MeetingHistoryEntry {
  return {
    id: row.id,
    meetingId: row.meeting_id,
    action: row.action,
    actorUserId: row.actor_user_id,
    actorName: row.actor_name,
    fromValues: jsonObject(row.from_values),
    toValues: jsonObject(row.to_values),
    error: row.error === null ? null : jsonObject(row.error),
    occurredAt: row.occurred_at,
    dedupeKey: row.dedupe_key,
  };
}

function rowToSync(row: SyncRow): CalendarSyncOperation {
  return {
    id: row.id,
    meetingId: row.meeting_id,
    operationType: row.operation_type,
    idempotencyKey: row.idempotency_key,
    providerEventId: row.provider_event_id,
    status: row.status,
    attempts: row.attempts,
    lastError: row.last_error,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

/** Calendar is PostgreSQL-only, matching the rest of the server-side ATS data. */
export function isCalendarPersistenceEnabled(): boolean {
  return isPostgresBackend();
}

export async function insertMeeting(meeting: Meeting): Promise<Meeting> {
  if (!isCalendarPersistenceEnabled()) return meeting;

  await getPostgresPool().query(
    `INSERT INTO calendar_meetings (
      id, candidate_id, vacancy_id, vacancy_title, organizer_user_id,
      meeting_type, status, starts_at, ends_at, duration_minutes, timezone,
      description, google_event_id, google_meet_url, created_by_user_id,
      updated_by_user_id, created_at, updated_at, confirmed_at, completed_at,
      cancelled_at, dedupe_key
    ) VALUES (
      $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11,
      $12, $13, $14, $15, $16, $17, $18, $19, $20, $21, $22
    )
    ON CONFLICT (dedupe_key) DO NOTHING`,
    [
      meeting.id,
      meeting.candidateId,
      meeting.vacancyId,
      meeting.vacancyTitle,
      meeting.organizerUserId,
      meeting.meetingType,
      meeting.status,
      meeting.startsAt,
      meeting.endsAt,
      meeting.durationMinutes,
      meeting.timezone,
      meeting.description,
      meeting.googleEventId,
      meeting.googleMeetUrl,
      meeting.createdByUserId,
      meeting.updatedByUserId,
      meeting.createdAt,
      meeting.updatedAt,
      meeting.confirmedAt,
      meeting.completedAt,
      meeting.cancelledAt,
      meeting.dedupeKey,
    ]
  );

  return meeting;
}

export async function updateMeeting(meeting: Meeting): Promise<Meeting> {
  if (!isCalendarPersistenceEnabled()) return meeting;

  await getPostgresPool().query(
    `UPDATE calendar_meetings SET
      candidate_id = $2, vacancy_id = $3, vacancy_title = $4,
      organizer_user_id = $5, meeting_type = $6, status = $7,
      starts_at = $8, ends_at = $9, duration_minutes = $10, timezone = $11,
      description = $12, google_event_id = $13, google_meet_url = $14,
      updated_by_user_id = $15, updated_at = $16, confirmed_at = $17,
      completed_at = $18, cancelled_at = $19
    WHERE id = $1`,
    [
      meeting.id,
      meeting.candidateId,
      meeting.vacancyId,
      meeting.vacancyTitle,
      meeting.organizerUserId,
      meeting.meetingType,
      meeting.status,
      meeting.startsAt,
      meeting.endsAt,
      meeting.durationMinutes,
      meeting.timezone,
      meeting.description,
      meeting.googleEventId,
      meeting.googleMeetUrl,
      meeting.updatedByUserId,
      meeting.updatedAt,
      meeting.confirmedAt,
      meeting.completedAt,
      meeting.cancelledAt,
    ]
  );

  return meeting;
}

export async function getMeeting(id: string): Promise<Meeting | null> {
  if (!isCalendarPersistenceEnabled()) return null;

  const result = await getPostgresPool().query<MeetingRow>(
    "SELECT * FROM calendar_meetings WHERE id = $1",
    [id]
  );
  return result.rows[0] ? rowToMeeting(result.rows[0]) : null;
}

export async function listMeetings(filter: CalendarQuery): Promise<Meeting[]> {
  if (!isCalendarPersistenceEnabled()) return [];

  const clauses: string[] = [];
  const values: unknown[] = [];
  const add = (expression: string, value: unknown): void => {
    values.push(value);
    clauses.push(expression.replace("$?", `$${values.length}`));
  };

  add("m.starts_at >= $?", filter.from);
  add("m.starts_at <= $?", filter.to);
  if (filter.recruiterId) {
    values.push(filter.recruiterId);
    const organizerParam = values.length;
    values.push(filter.recruiterId);
    const participantParam = values.length;
    clauses.push(
      `(m.organizer_user_id = $${organizerParam} OR EXISTS (
         SELECT 1 FROM calendar_meeting_participants p
         WHERE p.meeting_id = m.id AND p.is_active = true AND p.internal_user_id = $${participantParam}
       ))`
    );
  }
  if (filter.employeeId) {
    add(
      `EXISTS (
         SELECT 1 FROM calendar_meeting_participants p
         WHERE p.meeting_id = m.id AND p.is_active = true AND p.internal_user_id = $?
       )`,
      filter.employeeId
    );
  }
  if (filter.candidateId) add("m.candidate_id = $?", filter.candidateId);
  if (filter.vacancyId) add("m.vacancy_id = $?", filter.vacancyId);
  if (filter.meetingType) add("m.meeting_type = $?", filter.meetingType);
  if (filter.status) add("m.status = $?", filter.status);

  const where = clauses.length ? `WHERE ${clauses.join(" AND ")}` : "";
  const result = await getPostgresPool().query<MeetingRow>(
    `SELECT m.* FROM calendar_meetings m ${where} ORDER BY m.starts_at ASC`,
    values
  );
  return result.rows.map(rowToMeeting);
}

export async function insertParticipants(participants: readonly MeetingParticipant[]): Promise<void> {
  if (!isCalendarPersistenceEnabled() || participants.length === 0) return;

  const pool = getPostgresPool();
  for (const participant of participants) {
    await pool.query(
      `INSERT INTO calendar_meeting_participants (
        id, meeting_id, participant_kind, internal_user_id, external_person_id,
        email, display_name, role, response_status, availability_status,
        availability_checked_at, is_active, created_at, dedupe_key
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)
      ON CONFLICT (dedupe_key) DO NOTHING`,
      [
        participant.id,
        participant.meetingId,
        participant.participantKind,
        participant.internalUserId,
        participant.externalPersonId,
        participant.email,
        participant.displayName,
        participant.role,
        participant.responseStatus,
        participant.availabilityStatus,
        participant.availabilityCheckedAt,
        participant.isActive,
        participant.createdAt,
        participant.dedupeKey,
      ]
    );
  }
}

/** Archive old rows instead of deleting audit-relevant participant history. */
export async function replaceParticipants(
  meetingId: string,
  participants: readonly MeetingParticipant[]
): Promise<void> {
  if (!isCalendarPersistenceEnabled()) return;

  const now = new Date().toISOString();
  const pool = getPostgresPool();
  await pool.query(
    `UPDATE calendar_meeting_participants
     SET is_active = false
     WHERE meeting_id = $1 AND is_active = true`,
    [meetingId]
  );
  await insertParticipants(
    participants.map((participant) => ({ ...participant, isActive: true, createdAt: now }))
  );
}

export async function listParticipants(
  meetingId: string,
  options: { includeInactive?: boolean } = {}
): Promise<MeetingParticipant[]> {
  if (!isCalendarPersistenceEnabled()) return [];

  const activeClause = options.includeInactive ? "" : "AND is_active = true";
  const result = await getPostgresPool().query<ParticipantRow>(
    `SELECT * FROM calendar_meeting_participants
     WHERE meeting_id = $1 ${activeClause}
     ORDER BY created_at ASC`,
    [meetingId]
  );
  return result.rows.map(rowToParticipant);
}

export async function listParticipantsByMeetingIds(
  meetingIds: readonly string[]
): Promise<Map<string, MeetingParticipant[]>> {
  const result = new Map<string, MeetingParticipant[]>();
  if (!isCalendarPersistenceEnabled() || meetingIds.length === 0) return result;

  const rows = await getPostgresPool().query<ParticipantRow>(
    `SELECT * FROM calendar_meeting_participants
     WHERE meeting_id = ANY($1::text[]) AND is_active = true
     ORDER BY created_at ASC`,
    [[...meetingIds]]
  );
  for (const row of rows.rows) {
    const list = result.get(row.meeting_id) ?? [];
    list.push(rowToParticipant(row));
    result.set(row.meeting_id, list);
  }
  return result;
}

export async function updateParticipantAvailability(
  participantId: string,
  status: MeetingParticipant["availabilityStatus"],
  checkedAt: string
): Promise<void> {
  if (!isCalendarPersistenceEnabled()) return;

  await getPostgresPool().query(
    `UPDATE calendar_meeting_participants
     SET availability_status = $2, availability_checked_at = $3
     WHERE id = $1`,
    [participantId, status, checkedAt]
  );
}

export async function upsertExternalPerson(person: ExternalPerson): Promise<ExternalPerson> {
  if (!isCalendarPersistenceEnabled()) return person;

  await getPostgresPool().query(
    `INSERT INTO calendar_external_people (
      id, display_name, email, email_key, notes, created_by_user_id, created_at, updated_at
    ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
    ON CONFLICT (email_key) DO UPDATE SET
      display_name = excluded.display_name,
      notes = excluded.notes,
      updated_at = excluded.updated_at`,
    [
      person.id,
      person.displayName,
      person.email,
      person.emailKey,
      person.notes,
      person.createdByUserId,
      person.createdAt,
      person.updatedAt,
    ]
  );
  return person;
}

export async function listExternalPeople(): Promise<ExternalPerson[]> {
  if (!isCalendarPersistenceEnabled()) return [];

  const result = await getPostgresPool().query<ExternalPersonRow>(
    "SELECT * FROM calendar_external_people ORDER BY display_name, email_key"
  );
  return result.rows.map(rowToExternalPerson);
}

export async function upsertExternalCalendar(calendar: ExternalCalendar): Promise<ExternalCalendar> {
  if (!isCalendarPersistenceEnabled()) return calendar;

  await getPostgresPool().query(
    `INSERT INTO calendar_external_calendars (
      id, external_person_id, google_account_email, calendar_id, access_status,
      last_checked_at, connection_id, created_at, updated_at
    ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
    ON CONFLICT (external_person_id, calendar_id, google_account_email) DO UPDATE SET
      access_status = excluded.access_status,
      last_checked_at = excluded.last_checked_at,
      connection_id = excluded.connection_id,
      updated_at = excluded.updated_at`,
    [
      calendar.id,
      calendar.externalPersonId,
      calendar.googleAccountEmail,
      calendar.calendarId,
      calendar.accessStatus,
      calendar.lastCheckedAt,
      calendar.connectionId,
      calendar.createdAt,
      calendar.updatedAt,
    ]
  );
  return calendar;
}

export async function listExternalCalendars(
  externalPersonId: string
): Promise<ExternalCalendar[]> {
  if (!isCalendarPersistenceEnabled()) return [];

  const result = await getPostgresPool().query<ExternalCalendarRow>(
    `SELECT * FROM calendar_external_calendars
     WHERE external_person_id = $1 ORDER BY google_account_email, calendar_id`,
    [externalPersonId]
  );
  return result.rows.map(rowToExternalCalendar);
}

/** Ciphertext is written only by the server-side OAuth service. */
export async function upsertGoogleConnection(input: {
  connection: GoogleCalendarConnection;
  tokenPayloadEncrypted: string;
}): Promise<GoogleCalendarConnection> {
  if (!isCalendarPersistenceEnabled()) return input.connection;

  await getPostgresPool().query(
    `INSERT INTO calendar_google_connections (
      id, owner_kind, owner_user_id, external_person_id, google_account_email,
      calendar_id, token_payload_encrypted, scopes, token_expires_at, status,
      last_error, connected_at, updated_at, dedupe_key
    ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)
    ON CONFLICT (dedupe_key) DO UPDATE SET
      token_payload_encrypted = excluded.token_payload_encrypted,
      scopes = excluded.scopes,
      token_expires_at = excluded.token_expires_at,
      status = excluded.status,
      last_error = excluded.last_error,
      updated_at = excluded.updated_at`,
    [
      input.connection.id,
      input.connection.ownerKind,
      input.connection.ownerUserId,
      input.connection.externalPersonId,
      input.connection.googleAccountEmail,
      input.connection.calendarId,
      input.tokenPayloadEncrypted,
      input.connection.scopes,
      input.connection.tokenExpiresAt,
      input.connection.status,
      input.connection.lastError,
      input.connection.connectedAt,
      input.connection.updatedAt,
      input.connection.dedupeKey,
    ]
  );
  return input.connection;
}

export async function getGoogleConnection(input: {
  ownerKind: GoogleCalendarConnection["ownerKind"];
  ownerUserId?: string;
  externalPersonId?: string;
}): Promise<{ connection: GoogleCalendarConnection; tokenPayloadEncrypted: string } | null> {
  if (!isCalendarPersistenceEnabled()) return null;

  const clauses = ["owner_kind = $1"];
  const values: unknown[] = [input.ownerKind];
  if (input.ownerKind === "internal") {
    values.push(input.ownerUserId ?? "");
    clauses.push("owner_user_id = $2");
  } else {
    values.push(input.externalPersonId ?? "");
    clauses.push("external_person_id = $2");
  }

  const result = await getPostgresPool().query<ConnectionRow & { token_payload_encrypted: string }>(
    `SELECT * FROM calendar_google_connections WHERE ${clauses.join(" AND ")} LIMIT 1`,
    values
  );
  const row = result.rows[0];
  if (!row) return null;

  return {
    connection: rowToConnection(row),
    tokenPayloadEncrypted: row.token_payload_encrypted,
  };
}

export async function getGoogleConnectionById(
  id: string
): Promise<{ connection: GoogleCalendarConnection; tokenPayloadEncrypted: string } | null> {
  if (!isCalendarPersistenceEnabled()) return null;

  const result = await getPostgresPool().query<ConnectionRow & { token_payload_encrypted: string }>(
    "SELECT * FROM calendar_google_connections WHERE id = $1",
    [id]
  );
  const row = result.rows[0];
  if (!row) return null;

  return {
    connection: rowToConnection(row),
    tokenPayloadEncrypted: row.token_payload_encrypted,
  };
}

export async function listGoogleConnections(
  ownerKind: GoogleCalendarConnection["ownerKind"]
): Promise<GoogleCalendarConnection[]> {
  if (!isCalendarPersistenceEnabled()) return [];

  const result = await getPostgresPool().query<ConnectionRow>(
    "SELECT * FROM calendar_google_connections WHERE owner_kind = $1 ORDER BY updated_at DESC",
    [ownerKind]
  );
  return result.rows.map(rowToConnection);
}

export async function setGoogleConnectionStatus(
  id: string,
  status: GoogleCalendarConnection["status"],
  lastError: string | null
): Promise<void> {
  if (!isCalendarPersistenceEnabled()) return;

  await getPostgresPool().query(
    "UPDATE calendar_google_connections SET status = $2, last_error = $3, updated_at = $4 WHERE id = $1",
    [id, status, lastError, new Date().toISOString()]
  );
}

/** Disconnect keeps the audit row but removes the usable token material. */
export async function disconnectGoogleConnection(
  id: string,
  status: GoogleCalendarConnection["status"],
  lastError: string | null
): Promise<void> {
  if (!isCalendarPersistenceEnabled()) return;

  await getPostgresPool().query(
    `UPDATE calendar_google_connections
     SET status = $2, last_error = $3, token_payload_encrypted = '', updated_at = $4
     WHERE id = $1`,
    [id, status, lastError, new Date().toISOString()]
  );
}

export async function markExternalCalendarsRevoked(
  connectionId: string,
  updatedAt: string
): Promise<void> {
  if (!isCalendarPersistenceEnabled()) return;

  await getPostgresPool().query(
    `UPDATE calendar_external_calendars
     SET access_status = 'revoked', connection_id = NULL, updated_at = $2
     WHERE connection_id = $1`,
    [connectionId, updatedAt]
  );
}

export async function insertHistory(entries: readonly MeetingHistoryEntry[]): Promise<void> {
  if (!isCalendarPersistenceEnabled() || entries.length === 0) return;

  const pool = getPostgresPool();
  for (const entry of entries) {
    await pool.query(
      `INSERT INTO calendar_meeting_history (
        id, meeting_id, action, actor_user_id, actor_name,
        from_values, to_values, error, occurred_at, dedupe_key
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
      ON CONFLICT (dedupe_key) DO NOTHING`,
      [
        entry.id,
        entry.meetingId,
        entry.action,
        entry.actorUserId,
        entry.actorName,
        JSON.stringify(entry.fromValues),
        JSON.stringify(entry.toValues),
        entry.error ? JSON.stringify(entry.error) : null,
        entry.occurredAt,
        entry.dedupeKey,
      ]
    );
  }
}

export async function listHistory(meetingId: string): Promise<MeetingHistoryEntry[]> {
  if (!isCalendarPersistenceEnabled()) return [];

  const result = await getPostgresPool().query<HistoryRow>(
    "SELECT * FROM calendar_meeting_history WHERE meeting_id = $1 ORDER BY occurred_at DESC",
    [meetingId]
  );
  return result.rows.map(rowToHistory);
}

export async function insertSyncOperation(operation: CalendarSyncOperation): Promise<CalendarSyncOperation> {
  if (!isCalendarPersistenceEnabled()) return operation;

  await getPostgresPool().query(
    `INSERT INTO calendar_sync_operations (
      id, meeting_id, operation_type, idempotency_key, provider_event_id,
      status, attempts, last_error, created_at, updated_at
    ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
    ON CONFLICT (idempotency_key) DO NOTHING`,
    [
      operation.id,
      operation.meetingId,
      operation.operationType,
      operation.idempotencyKey,
      operation.providerEventId,
      operation.status,
      operation.attempts,
      operation.lastError,
      operation.createdAt,
      operation.updatedAt,
    ]
  );
  return operation;
}

export async function getSyncOperationByIdempotencyKey(
  key: string
): Promise<CalendarSyncOperation | null> {
  if (!isCalendarPersistenceEnabled()) return null;

  const result = await getPostgresPool().query<SyncRow>(
    "SELECT * FROM calendar_sync_operations WHERE idempotency_key = $1",
    [key]
  );
  return result.rows[0] ? rowToSync(result.rows[0]) : null;
}

export async function updateSyncOperation(
  key: string,
  patch: {
    status?: CalendarSyncOperation["status"];
    providerEventId?: string | null;
    attempts?: number;
    lastError?: string | null;
  }
): Promise<void> {
  if (!isCalendarPersistenceEnabled()) return;

  const clauses: string[] = [];
  const values: unknown[] = [];
  const add = (column: string, value: unknown): void => {
    values.push(value);
    clauses.push(`${column} = $${values.length}`);
  };

  if (patch.status) add("status", patch.status);
  if (patch.providerEventId !== undefined) add("provider_event_id", patch.providerEventId);
  if (patch.attempts !== undefined) add("attempts", patch.attempts);
  if (patch.lastError !== undefined) add("last_error", patch.lastError);
  if (clauses.length === 0) return;

  values.push(new Date().toISOString());
  const updatedAtParam = values.length;
  values.push(key);
  const keyParam = values.length;
  await getPostgresPool().query(
    `UPDATE calendar_sync_operations SET ${clauses.join(", ")}, updated_at = $${updatedAtParam}
     WHERE idempotency_key = $${keyParam}`,
    values
  );
}
