-- Server-issued impersonation sessions and audit trail

CREATE TABLE IF NOT EXISTS public.impersonation_sessions (
  id             TEXT PRIMARY KEY,
  actor_user_id  TEXT NOT NULL,
  actor_name     TEXT NOT NULL,
  actor_role     TEXT NOT NULL,
  target_user_id TEXT NOT NULL,
  target_name    TEXT NOT NULL,
  target_role    TEXT NOT NULL,
  reason         TEXT,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
  expires_at     TIMESTAMPTZ NOT NULL,
  revoked_at     TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_impersonation_sessions_actor
  ON public.impersonation_sessions (actor_user_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_impersonation_sessions_target
  ON public.impersonation_sessions (target_user_id, created_at DESC);

CREATE TABLE IF NOT EXISTS public.access_audit_events (
  id            TEXT PRIMARY KEY,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  action        TEXT NOT NULL,
  actor_user_id TEXT NOT NULL,
  actor_name    TEXT NOT NULL,
  actor_role    TEXT NOT NULL,
  target_user_id TEXT,
  target_name   TEXT,
  metadata      JSONB NOT NULL DEFAULT '{}'::jsonb
);

CREATE INDEX IF NOT EXISTS idx_access_audit_events_created_at
  ON public.access_audit_events (created_at DESC);

CREATE INDEX IF NOT EXISTS idx_access_audit_events_actor
  ON public.access_audit_events (actor_user_id, created_at DESC);

ALTER TABLE public.impersonation_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.access_audit_events ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Super administrators manage impersonation sessions" ON public.impersonation_sessions;
CREATE POLICY "Super administrators manage impersonation sessions"
  ON public.impersonation_sessions
  FOR ALL
  TO authenticated
  USING (public.is_super_admin())
  WITH CHECK (public.is_super_admin());

DROP POLICY IF EXISTS "Super administrators read audit events" ON public.access_audit_events;
CREATE POLICY "Super administrators read audit events"
  ON public.access_audit_events
  FOR SELECT
  TO authenticated
  USING (public.is_super_admin());
