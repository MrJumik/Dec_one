-- Local PostgreSQL compatibility schema for December One.
-- Mirrors the server-side SQLite store so existing JSON payloads can be imported
-- byte-for-byte without conversion or destructive re-seeding.

CREATE TABLE IF NOT EXISTS app_entities (
  kind TEXT NOT NULL,
  entity_id TEXT NOT NULL,
  payload TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  PRIMARY KEY (kind, entity_id)
);

CREATE INDEX IF NOT EXISTS idx_local_app_entities_kind
  ON app_entities(kind);

CREATE TABLE IF NOT EXISTS candidates (
  id TEXT PRIMARY KEY,
  base TEXT NOT NULL,
  phone TEXT NOT NULL,
  email TEXT NOT NULL DEFAULT '',
  full_name TEXT NOT NULL DEFAULT '',
  stage TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL,
  archived INTEGER NOT NULL DEFAULT 0,
  payload TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_local_candidates_base
  ON candidates(base);

CREATE INDEX IF NOT EXISTS idx_local_candidates_created
  ON candidates(created_at DESC);

CREATE INDEX IF NOT EXISTS idx_local_candidates_phone
  ON candidates(phone);

CREATE TABLE IF NOT EXISTS candidate_interactions (
  id TEXT PRIMARY KEY,
  candidate_id TEXT NOT NULL,
  created_at TEXT NOT NULL,
  payload TEXT NOT NULL,
  FOREIGN KEY (candidate_id) REFERENCES candidates(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_local_interactions_candidate
  ON candidate_interactions(candidate_id);

CREATE TABLE IF NOT EXISTS user_base_access (
  user_id TEXT PRIMARY KEY,
  allowed_base_ids TEXT,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS user_credentials (
  user_id TEXT PRIMARY KEY,
  password_hash TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS user_preferences (
  user_id TEXT NOT NULL,
  preference_key TEXT NOT NULL,
  payload TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  PRIMARY KEY (user_id, preference_key)
);

CREATE INDEX IF NOT EXISTS idx_local_user_preferences_user
  ON user_preferences(user_id);

-- Tracks one-time imports so an import can never silently overwrite live data.
CREATE TABLE IF NOT EXISTS local_import_meta (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

-- Server-side impersonation and audit records. These replace the former
-- Supabase REST tables and are written only through server code.
CREATE TABLE IF NOT EXISTS impersonation_sessions (
  id TEXT PRIMARY KEY,
  actor_user_id TEXT NOT NULL,
  actor_name TEXT NOT NULL,
  actor_role TEXT NOT NULL,
  target_user_id TEXT NOT NULL,
  target_name TEXT NOT NULL,
  target_role TEXT NOT NULL,
  target_email TEXT NOT NULL DEFAULT '',
  target_initials TEXT NOT NULL DEFAULT '',
  target_avatar_color TEXT,
  reason TEXT,
  created_at TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  revoked_at TEXT
);

CREATE INDEX IF NOT EXISTS idx_local_impersonation_actor
  ON impersonation_sessions (actor_user_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_local_impersonation_target
  ON impersonation_sessions (target_user_id, created_at DESC);

CREATE TABLE IF NOT EXISTS impersonation_exchange_tokens (
  token_id TEXT PRIMARY KEY,
  session_id TEXT NOT NULL REFERENCES impersonation_sessions (id) ON DELETE CASCADE,
  expires_at TEXT NOT NULL,
  consumed_at TEXT
);

CREATE INDEX IF NOT EXISTS idx_local_impersonation_exchange_session
  ON impersonation_exchange_tokens (session_id);

CREATE TABLE IF NOT EXISTS access_audit_events (
  id TEXT PRIMARY KEY,
  created_at TEXT NOT NULL,
  action TEXT NOT NULL,
  actor_user_id TEXT NOT NULL,
  actor_name TEXT NOT NULL,
  actor_role TEXT NOT NULL,
  target_user_id TEXT,
  target_name TEXT,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb
);

CREATE INDEX IF NOT EXISTS idx_local_access_audit_created
  ON access_audit_events (created_at DESC);

CREATE INDEX IF NOT EXISTS idx_local_access_audit_actor
  ON access_audit_events (actor_user_id, created_at DESC);

-- Scoped credentials for the Chrome extension bridge. Only SHA-256 hashes are
-- stored; the raw key is printed once by the creation script and never persisted.
CREATE TABLE IF NOT EXISTS bridge_api_keys (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL DEFAULT '',
  key_prefix TEXT NOT NULL,
  key_hash TEXT NOT NULL UNIQUE,
  user_id TEXT NOT NULL,
  scopes TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'active',
  created_at TEXT NOT NULL,
  created_by TEXT NOT NULL DEFAULT '',
  expires_at TEXT,
  revoked_at TEXT,
  last_used_at TEXT
);

CREATE INDEX IF NOT EXISTS idx_local_bridge_api_keys_user
  ON bridge_api_keys (user_id);

CREATE INDEX IF NOT EXISTS idx_local_bridge_api_keys_prefix
  ON bridge_api_keys (key_prefix);

-- ---------------------------------------------------------------------------
-- Recruiter analytics (additive; candidate and app_entities payloads stay intact)
-- ---------------------------------------------------------------------------

-- Append-only event stream. Current state is never used as a substitute for a
-- missing event: reports read from here and from the point-in-time snapshots
-- below. `dedupe_key` makes retries safe without rewriting history.
CREATE TABLE IF NOT EXISTS analytics_events (
  id TEXT PRIMARY KEY,
  entity_kind TEXT NOT NULL CHECK (entity_kind IN ('candidate', 'position')),
  entity_id TEXT NOT NULL,
  occurred_at TEXT NOT NULL,
  recorded_at TEXT NOT NULL,
  event_type TEXT NOT NULL,
  actor_user_id TEXT,
  actor_name TEXT,
  effective_user_id TEXT,
  impersonation_session_id TEXT,
  from_stage TEXT,
  to_stage TEXT,
  from_owner_user_id TEXT,
  to_owner_user_id TEXT,
  from_base TEXT,
  to_base TEXT,
  from_department_id TEXT,
  to_department_id TEXT,
  vacancy_id TEXT,
  department_id TEXT,
  seniority_id TEXT,
  source_id TEXT,
  rejection_reason_id TEXT,
  reason TEXT,
  dedupe_key TEXT NOT NULL UNIQUE,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb
);

CREATE INDEX IF NOT EXISTS idx_analytics_events_entity_time
  ON analytics_events (entity_kind, entity_id, occurred_at DESC);
CREATE INDEX IF NOT EXISTS idx_analytics_events_type_time
  ON analytics_events (event_type, occurred_at DESC);
CREATE INDEX IF NOT EXISTS idx_analytics_events_actor_time
  ON analytics_events (effective_user_id, occurred_at DESC);
CREATE INDEX IF NOT EXISTS idx_analytics_events_vacancy_time
  ON analytics_events (vacancy_id, occurred_at DESC);
CREATE INDEX IF NOT EXISTS idx_analytics_events_department_time
  ON analytics_events (department_id, occurred_at DESC);

-- Point-in-time subject context. Existing rows keep a NULL value; no event is
-- rewritten or backdated. The column is additive for byte-compatible imports.
ALTER TABLE analytics_events ADD COLUMN IF NOT EXISTS subject_snapshot JSONB;

CREATE INDEX IF NOT EXISTS idx_analytics_events_occurred
  ON analytics_events (occurred_at DESC);
CREATE INDEX IF NOT EXISTS idx_analytics_events_seniority_time
  ON analytics_events (seniority_id, occurred_at DESC);
CREATE INDEX IF NOT EXISTS idx_analytics_events_source_time
  ON analytics_events (source_id, occurred_at DESC);
CREATE INDEX IF NOT EXISTS idx_analytics_events_subject_snapshot
  ON analytics_events USING GIN (subject_snapshot);
CREATE INDEX IF NOT EXISTS idx_analytics_events_subject_base_time
  ON analytics_events ((subject_snapshot ->> 'base'), occurred_at DESC);

-- Current indexable candidate dimensions. Values are copied from the JSON
-- payload; the payload itself remains byte-for-byte compatible with old rows.
CREATE TABLE IF NOT EXISTS candidate_analytics (
  candidate_id TEXT PRIMARY KEY REFERENCES candidates(id) ON DELETE CASCADE,
  vacancy_id TEXT,
  department_id TEXT,
  seniority_id TEXT,
  source_id TEXT,
  owner_user_id TEXT,
  rejection_reason_id TEXT,
  first_contact_at TEXT,
  offer_sent_at TEXT,
  offer_accepted_at TEXT,
  hired_at TEXT,
  base TEXT NOT NULL,
  stage TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_candidate_analytics_vacancy
  ON candidate_analytics (vacancy_id);
CREATE INDEX IF NOT EXISTS idx_candidate_analytics_owner
  ON candidate_analytics (owner_user_id);
CREATE INDEX IF NOT EXISTS idx_candidate_analytics_source
  ON candidate_analytics (source_id);
CREATE INDEX IF NOT EXISTS idx_candidate_analytics_seniority
  ON candidate_analytics (seniority_id);
CREATE INDEX IF NOT EXISTS idx_candidate_analytics_hired
  ON candidate_analytics (hired_at);
CREATE INDEX IF NOT EXISTS idx_candidate_analytics_department
  ON candidate_analytics (department_id);
CREATE INDEX IF NOT EXISTS idx_candidate_analytics_base_stage
  ON candidate_analytics (base, stage);

-- Vacancy lifecycle timestamps used by Time to Fill. Positions live in
-- app_entities; this table only adds the lifecycle projection.
CREATE TABLE IF NOT EXISTS position_analytics (
  position_id TEXT PRIMARY KEY,
  opened_at TEXT,
  closed_at TEXT,
  filled_at TEXT,
  department_id TEXT,
  owner_user_id TEXT,
  hiring_manager_user_id TEXT,
  status TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_position_analytics_opened
  ON position_analytics (opened_at);
CREATE INDEX IF NOT EXISTS idx_position_analytics_department
  ON position_analytics (department_id);

-- Rename-safe managed catalogs. Labels are i18n keys resolved in the UI.
CREATE TABLE IF NOT EXISTS analytics_dimensions (
  kind TEXT NOT NULL CHECK (kind IN ('seniority', 'source', 'rejection_reason', 'department')),
  id TEXT NOT NULL,
  label_key TEXT NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT true,
  sort_order INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (kind, id)
);

INSERT INTO analytics_dimensions (kind, id, label_key, is_active, sort_order)
VALUES
  ('seniority', 'junior', 'analytics.seniority.junior', true, 10),
  ('seniority', 'middle', 'analytics.seniority.middle', true, 20),
  ('seniority', 'senior', 'analytics.seniority.senior', true, 30),
  ('source', 'work_ua', 'analytics.sources.workUa', true, 10),
  ('source', 'linkedin', 'analytics.sources.linkedin', true, 20),
  ('source', 'djinni', 'analytics.sources.djinni', true, 30),
  ('source', 'referral', 'analytics.sources.referral', true, 40),
  ('source', 'telegram', 'analytics.sources.telegram', true, 50),
  ('source', 'website', 'analytics.sources.website', true, 60),
  ('source', 'other', 'analytics.sources.other', true, 70),
  ('rejection_reason', 'compensation', 'analytics.rejectionReasons.compensation', true, 10),
  ('rejection_reason', 'experience_mismatch', 'analytics.rejectionReasons.experienceMismatch', true, 20),
  ('rejection_reason', 'no_interest', 'analytics.rejectionReasons.noInterest', true, 30),
  ('rejection_reason', 'position_closed', 'analytics.rejectionReasons.positionClosed', true, 40),
  ('rejection_reason', 'other', 'analytics.rejectionReasons.other', true, 50),
  ('department', 'bu', 'analytics.departments.bu', true, 10),
  ('department', 'rnd', 'analytics.departments.rnd', true, 20),
  ('department', 'eng', 'analytics.departments.eng', true, 30),
  ('department', 'mass', 'analytics.departments.mass', true, 40)
ON CONFLICT (kind, id) DO NOTHING;

-- Saved analytics report definitions. Config stays schemaless so metric sets and
-- filter presets can evolve without a data migration; permissions are resolved
-- from the owner plus explicit user/role grants.
CREATE TABLE IF NOT EXISTS analytics_report_templates (
  id TEXT PRIMARY KEY,
  owner_user_id TEXT NOT NULL,
  name TEXT NOT NULL,
  config JSONB NOT NULL,
  visibility TEXT NOT NULL DEFAULT 'personal' CHECK (visibility IN ('personal', 'shared')),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_analytics_report_templates_owner
  ON analytics_report_templates (owner_user_id, updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_analytics_report_templates_visibility
  ON analytics_report_templates (visibility);

CREATE TABLE IF NOT EXISTS analytics_report_template_grants (
  id TEXT PRIMARY KEY,
  template_id TEXT NOT NULL
    REFERENCES analytics_report_templates(id) ON DELETE CASCADE,
  user_id TEXT,
  role_id TEXT,
  permission TEXT NOT NULL CHECK (permission IN ('view', 'edit')),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  CHECK (user_id IS NOT NULL OR role_id IS NOT NULL)
);

-- COALESCE keeps user-only and role-only grants unique without forcing sentinel
-- values into the nullable columns.
CREATE UNIQUE INDEX IF NOT EXISTS idx_analytics_template_grants_unique
  ON analytics_report_template_grants (
    template_id, COALESCE(user_id, ''), COALESCE(role_id, '')
  );
CREATE INDEX IF NOT EXISTS idx_analytics_template_grants_template
  ON analytics_report_template_grants (template_id);
CREATE INDEX IF NOT EXISTS idx_analytics_template_grants_user
  ON analytics_report_template_grants (user_id);
CREATE INDEX IF NOT EXISTS idx_analytics_template_grants_role
  ON analytics_report_template_grants (role_id);

-- Additive backfill of the projection for candidates that predate analytics.
-- No event is invented and no existing row is overwritten.
INSERT INTO candidate_analytics (
  candidate_id, vacancy_id, department_id, seniority_id, source_id,
  owner_user_id, rejection_reason_id, first_contact_at, offer_sent_at,
  offer_accepted_at, hired_at, base, stage, updated_at
)
SELECT
  c.id,
  NULLIF(c.payload::jsonb ->> 'vacancyId', ''),
  NULLIF(c.payload::jsonb ->> 'departmentId', ''),
  NULLIF(c.payload::jsonb ->> 'seniority', ''),
  COALESCE(NULLIF(c.payload::jsonb ->> 'sourceId', ''), NULLIF(c.payload::jsonb ->> 'source', '')),
  COALESCE(NULLIF(c.payload::jsonb -> 'owner' ->> 'id', ''), NULLIF(c.payload::jsonb ->> 'recruiter', '')),
  NULLIF(c.payload::jsonb ->> 'rejectionReasonId', ''),
  NULLIF(c.payload::jsonb ->> 'firstContactAt', ''),
  NULLIF(c.payload::jsonb ->> 'offerSentAt', ''),
  NULLIF(c.payload::jsonb ->> 'offerAcceptedAt', ''),
  NULLIF(c.payload::jsonb ->> 'hiredAt', ''),
  c.base,
  c.stage,
  c.updated_at
FROM candidates c
WHERE jsonb_typeof(c.payload::jsonb) = 'object'
ON CONFLICT (candidate_id) DO NOTHING;

-- Same additive projection for vacancies. Lifecycle timestamps that are absent
-- from a legacy payload stay NULL rather than being backdated.
INSERT INTO position_analytics (
  position_id, opened_at, closed_at, filled_at, department_id,
  owner_user_id, hiring_manager_user_id, status, updated_at
)
SELECT
  e.entity_id,
  NULLIF(e.payload::jsonb ->> 'openedAt', ''),
  NULLIF(e.payload::jsonb ->> 'closedAt', ''),
  NULLIF(e.payload::jsonb ->> 'filledAt', ''),
  NULLIF(e.payload::jsonb ->> 'departmentId', ''),
  NULLIF(e.payload::jsonb ->> 'ownerUserId', ''),
  NULLIF(e.payload::jsonb ->> 'hiringManagerUserId', ''),
  COALESCE(NULLIF(e.payload::jsonb ->> 'status', ''), 'draft'),
  e.updated_at
FROM app_entities e
WHERE e.kind = 'positions' AND jsonb_typeof(e.payload::jsonb) = 'object'
ON CONFLICT (position_id) DO NOTHING;

-- ---------------------------------------------------------------------------
-- Recruiting calendar. Meetings are first-class PostgreSQL entities; Google is
-- only a sync/availability adapter. No private Google event data is stored.
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS calendar_external_people (
  id TEXT PRIMARY KEY,
  display_name TEXT NOT NULL,
  email TEXT NOT NULL,
  email_key TEXT NOT NULL UNIQUE,
  notes TEXT,
  created_by_user_id TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS calendar_meetings (
  id TEXT PRIMARY KEY,
  candidate_id TEXT REFERENCES candidates(id) ON DELETE SET NULL,
  vacancy_id TEXT,
  vacancy_title TEXT,
  organizer_user_id TEXT NOT NULL,
  meeting_type TEXT NOT NULL CHECK (
    meeting_type IN ('initial', 'technical', 'final', 'other')
  ),
  status TEXT NOT NULL CHECK (
    status IN ('planned', 'confirmed', 'completed', 'cancelled')
  ),
  starts_at TEXT NOT NULL,
  ends_at TEXT NOT NULL,
  duration_minutes INTEGER NOT NULL CHECK (duration_minutes > 0),
  timezone TEXT NOT NULL DEFAULT 'UTC',
  description TEXT,
  google_event_id TEXT UNIQUE,
  google_meet_url TEXT,
  created_by_user_id TEXT,
  updated_by_user_id TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  confirmed_at TEXT,
  completed_at TEXT,
  cancelled_at TEXT,
  dedupe_key TEXT NOT NULL UNIQUE
);

CREATE INDEX IF NOT EXISTS idx_calendar_meetings_candidate_time
  ON calendar_meetings (candidate_id, starts_at DESC);
CREATE INDEX IF NOT EXISTS idx_calendar_meetings_organizer_time
  ON calendar_meetings (organizer_user_id, starts_at DESC);
CREATE INDEX IF NOT EXISTS idx_calendar_meetings_vacancy
  ON calendar_meetings (vacancy_id);
CREATE INDEX IF NOT EXISTS idx_calendar_meetings_starts_at
  ON calendar_meetings (starts_at DESC);
CREATE INDEX IF NOT EXISTS idx_calendar_meetings_status
  ON calendar_meetings (status);

CREATE TABLE IF NOT EXISTS calendar_meeting_participants (
  id TEXT PRIMARY KEY,
  meeting_id TEXT NOT NULL REFERENCES calendar_meetings(id) ON DELETE CASCADE,
  participant_kind TEXT NOT NULL CHECK (participant_kind IN ('internal', 'external')),
  internal_user_id TEXT,
  external_person_id TEXT REFERENCES calendar_external_people(id) ON DELETE SET NULL,
  email TEXT NOT NULL,
  display_name TEXT NOT NULL,
  role TEXT NOT NULL CHECK (
    role IN ('organizer', 'recruiter', 'interviewer', 'observer', 'external')
  ),
  response_status TEXT NOT NULL DEFAULT 'unknown' CHECK (
    response_status IN ('unknown', 'needs_action', 'accepted', 'declined', 'tentative')
  ),
  availability_status TEXT NOT NULL DEFAULT 'unverified' CHECK (
    availability_status IN ('unverified', 'available', 'busy', 'access_denied')
  ),
  availability_checked_at TEXT,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TEXT NOT NULL,
  dedupe_key TEXT NOT NULL UNIQUE
);

CREATE INDEX IF NOT EXISTS idx_calendar_participants_meeting
  ON calendar_meeting_participants (meeting_id, is_active);
CREATE INDEX IF NOT EXISTS idx_calendar_participants_internal
  ON calendar_meeting_participants (internal_user_id);
CREATE INDEX IF NOT EXISTS idx_calendar_participants_external
  ON calendar_meeting_participants (external_person_id);

CREATE TABLE IF NOT EXISTS calendar_external_calendars (
  id TEXT PRIMARY KEY,
  external_person_id TEXT NOT NULL REFERENCES calendar_external_people(id) ON DELETE CASCADE,
  google_account_email TEXT NOT NULL,
  calendar_id TEXT NOT NULL DEFAULT 'primary',
  access_status TEXT NOT NULL DEFAULT 'unverified' CHECK (
    access_status IN ('unverified', 'available', 'denied', 'revoked')
  ),
  last_checked_at TEXT,
  connection_id TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  UNIQUE (external_person_id, calendar_id, google_account_email)
);

CREATE TABLE IF NOT EXISTS calendar_google_connections (
  id TEXT PRIMARY KEY,
  owner_kind TEXT NOT NULL CHECK (owner_kind IN ('internal', 'external')),
  owner_user_id TEXT,
  external_person_id TEXT REFERENCES calendar_external_people(id) ON DELETE CASCADE,
  google_account_email TEXT NOT NULL,
  calendar_id TEXT NOT NULL DEFAULT 'primary',
  -- AES-256-GCM payload: base64(iv:authTag:ciphertext). Never plaintext.
  token_payload_encrypted TEXT NOT NULL,
  scopes TEXT NOT NULL,
  token_expires_at TEXT,
  status TEXT NOT NULL CHECK (status IN ('active', 'expired', 'revoked', 'disconnected')),
  last_error TEXT,
  connected_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  dedupe_key TEXT NOT NULL UNIQUE,
  CHECK (
    (owner_kind = 'internal' AND owner_user_id IS NOT NULL) OR
    (owner_kind = 'external' AND external_person_id IS NOT NULL)
  )
);

CREATE INDEX IF NOT EXISTS idx_calendar_connections_owner
  ON calendar_google_connections (owner_kind, owner_user_id, external_person_id);

CREATE TABLE IF NOT EXISTS calendar_meeting_history (
  id TEXT PRIMARY KEY,
  meeting_id TEXT NOT NULL REFERENCES calendar_meetings(id) ON DELETE CASCADE,
  action TEXT NOT NULL CHECK (
    action IN (
      'created', 'rescheduled', 'confirmed', 'cancelled', 'completed', 'participants_changed',
      'sync_created', 'sync_updated', 'sync_cancelled', 'sync_failed',
      'availability_checked'
    )
  ),
  actor_user_id TEXT,
  actor_name TEXT,
  from_values JSONB NOT NULL DEFAULT '{}'::jsonb,
  to_values JSONB NOT NULL DEFAULT '{}'::jsonb,
  error JSONB,
  occurred_at TEXT NOT NULL,
  dedupe_key TEXT NOT NULL UNIQUE
);

CREATE INDEX IF NOT EXISTS idx_calendar_history_meeting_time
  ON calendar_meeting_history (meeting_id, occurred_at DESC);
CREATE INDEX IF NOT EXISTS idx_calendar_history_actor_time
  ON calendar_meeting_history (actor_user_id, occurred_at DESC);

-- Idempotency boundary for ATS -> Google sync. Retries reuse the same key.
CREATE TABLE IF NOT EXISTS calendar_sync_operations (
  id TEXT PRIMARY KEY,
  meeting_id TEXT NOT NULL REFERENCES calendar_meetings(id) ON DELETE CASCADE,
  operation_type TEXT NOT NULL CHECK (operation_type IN ('create', 'update', 'cancel')),
  idempotency_key TEXT NOT NULL UNIQUE,
  provider_event_id TEXT,
  status TEXT NOT NULL CHECK (status IN ('pending', 'synced', 'failed', 'skipped')),
  attempts INTEGER NOT NULL DEFAULT 0,
  last_error TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_calendar_sync_meeting
  ON calendar_sync_operations (meeting_id, created_at DESC);

-- ---------------------------------------------------------------------------
-- X-Ray sourcing. Search history and analytics are first-class PostgreSQL
-- records owned by the authenticated user. No browser storage is involved.
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS xray_search_history (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  name TEXT NOT NULL,
  skills TEXT NOT NULL DEFAULT '[]',
  mandatory_skills TEXT NOT NULL DEFAULT '[]',
  optional_skills TEXT NOT NULL DEFAULT '[]',
  exact_mandatory BOOLEAN NOT NULL DEFAULT false,
  exact_optional BOOLEAN NOT NULL DEFAULT false,
  locations TEXT NOT NULL DEFAULT '[]',
  sources TEXT NOT NULL DEFAULT '[]',
  mode TEXT NOT NULL DEFAULT 'candidates',
  exclude_keywords TEXT NOT NULL DEFAULT '[]',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_xray_history_user_created
  ON xray_search_history (user_id, created_at DESC);

CREATE TABLE IF NOT EXISTS xray_search_events (
  id BIGSERIAL PRIMARY KEY,
  user_id TEXT NOT NULL,
  occurred_at TEXT NOT NULL,
  event_type TEXT NOT NULL CHECK (
    event_type IN ('search', 'result_open', 'original_open')
  ),
  session_id TEXT,
  query_hash TEXT,
  mode TEXT,
  result_id TEXT,
  url TEXT,
  source_id TEXT,
  source_label TEXT,
  search_page INTEGER,
  position INTEGER,
  relevance_score DOUBLE PRECISION,
  match_reasons TEXT NOT NULL DEFAULT '[]',
  filters JSONB NOT NULL DEFAULT '{}'::jsonb,
  result_count INTEGER,
  duration_ms INTEGER
);

CREATE INDEX IF NOT EXISTS idx_xray_events_user_time
  ON xray_search_events (user_id, occurred_at DESC);
CREATE INDEX IF NOT EXISTS idx_xray_events_user_type_source
  ON xray_search_events (user_id, event_type, source_id);
