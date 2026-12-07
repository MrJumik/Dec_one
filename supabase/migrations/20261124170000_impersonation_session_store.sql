-- Durable exchange tokens and atomic replay protection for impersonation sessions

ALTER TABLE public.impersonation_sessions
  ADD COLUMN IF NOT EXISTS target_email TEXT,
  ADD COLUMN IF NOT EXISTS target_initials TEXT,
  ADD COLUMN IF NOT EXISTS target_avatar_color TEXT;

UPDATE public.impersonation_sessions
SET target_email = COALESCE(target_email, ''),
    target_initials = COALESCE(target_initials, '')
WHERE target_email IS NULL OR target_initials IS NULL;

ALTER TABLE public.impersonation_sessions
  ALTER COLUMN target_email SET NOT NULL,
  ALTER COLUMN target_initials SET NOT NULL;

CREATE TABLE IF NOT EXISTS public.impersonation_exchange_tokens (
  token_id    TEXT PRIMARY KEY,
  session_id  TEXT NOT NULL REFERENCES public.impersonation_sessions(id) ON DELETE CASCADE,
  expires_at  TIMESTAMPTZ NOT NULL,
  consumed_at TIMESTAMPTZ,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_impersonation_exchange_tokens_session
  ON public.impersonation_exchange_tokens (session_id);

ALTER TABLE public.impersonation_exchange_tokens ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Super administrators manage impersonation exchange tokens"
  ON public.impersonation_exchange_tokens;
CREATE POLICY "Super administrators manage impersonation exchange tokens"
  ON public.impersonation_exchange_tokens
  FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.impersonation_sessions s
      WHERE s.id = session_id AND public.is_super_admin()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1
      FROM public.impersonation_sessions s
      WHERE s.id = session_id AND public.is_super_admin()
    )
  );

-- Consumes the token exactly once. PostgREST exposes this as an RPC endpoint.
CREATE OR REPLACE FUNCTION public.consume_impersonation_exchange_token(
  p_token_id TEXT,
  p_session_id TEXT
)
RETURNS TABLE (session_id TEXT)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE public.impersonation_exchange_tokens AS token
     SET consumed_at = now()
   WHERE token.token_id = p_token_id
     AND token.session_id = p_session_id
     AND token.consumed_at IS NULL
     AND token.expires_at > now()
  RETURNING token.session_id;
END;
$$;

REVOKE ALL ON FUNCTION public.consume_impersonation_exchange_token(TEXT, TEXT) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.consume_impersonation_exchange_token(TEXT, TEXT) FROM authenticated;
GRANT EXECUTE ON FUNCTION public.consume_impersonation_exchange_token(TEXT, TEXT) TO service_role;
