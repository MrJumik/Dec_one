-- Logical candidate bases, keyword tags, persistent interaction history and
-- the initial "Created" pipeline stage. Forward-only: earlier migrations stay untouched.

CREATE TABLE IF NOT EXISTS public.candidate_bases (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  slug TEXT NOT NULL,
  name TEXT NOT NULL,
  description TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (company_id, slug)
);

ALTER TABLE public.candidate_bases ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS candidate_bases_select_company ON public.candidate_bases;
CREATE POLICY candidate_bases_select_company ON public.candidate_bases
  FOR SELECT TO authenticated
  USING (
    company_id = public.current_user_company_id()
    AND (
      public.is_admin()
      OR public.is_team_lead()
      OR public.is_recruiter()
      OR public.can_access_candidate_base(id)
    )
  );

DROP POLICY IF EXISTS candidate_bases_modify_admin ON public.candidate_bases;
CREATE POLICY candidate_bases_modify_admin ON public.candidate_bases
  FOR ALL TO authenticated
  USING (company_id = public.current_user_company_id() AND public.is_admin())
  WITH CHECK (company_id = public.current_user_company_id() AND public.is_admin());

-- Stable seed IDs so the application can map slugs without an extra lookup.
INSERT INTO public.candidate_bases (id, company_id, slug, name, description, sort_order)
VALUES
  ('00000000-0000-4000-8000-000000000301', '00000000-0000-4000-8000-000000000001', 'mass', 'Mass', 'Mass hiring', 2),
  ('00000000-0000-4000-8000-000000000302', '00000000-0000-4000-8000-000000000001', 'dec_1', 'Dec 1', 'BU, RnD and Eng hiring', 1)
ON CONFLICT (company_id, slug) DO NOTHING;

-- Per-user base access. NULL means unrestricted; an empty array means no access.
ALTER TABLE public.users
  ADD COLUMN IF NOT EXISTS allowed_base_ids TEXT[];

CREATE OR REPLACE FUNCTION public.can_access_candidate_base(p_base_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT
    p_base_id IS NULL
    OR public.is_admin()
    OR public.is_team_lead()
    OR EXISTS (
      SELECT 1
        FROM public.users u
        JOIN public.candidate_bases b ON b.id = p_base_id
       WHERE u.id = auth.uid()
         AND (
           u.allowed_base_ids IS NULL
           OR b.slug = ANY (u.allowed_base_ids)
         )
    );
$$;

REVOKE ALL ON FUNCTION public.can_access_candidate_base(UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.can_access_candidate_base(UUID) TO authenticated;

ALTER TABLE public.candidates
  ADD COLUMN IF NOT EXISTS base_id UUID REFERENCES public.candidate_bases(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS keywords TEXT[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS keyword_search TEXT;

UPDATE public.candidates
   SET base_id = '00000000-0000-4000-8000-000000000301'
 WHERE base_id IS NULL;

CREATE INDEX IF NOT EXISTS idx_candidates_base_id ON public.candidates (base_id);
CREATE INDEX IF NOT EXISTS idx_candidates_keyword_search_trgm
  ON public.candidates USING gin (keyword_search gin_trgm_ops);

-- Restrictive policies AND with the existing permissive company/owner policies,
-- so access is denied regardless of role or ownership.
DROP POLICY IF EXISTS candidates_base_access ON public.candidates;
CREATE POLICY candidates_base_access ON public.candidates
  AS RESTRICTIVE FOR ALL TO authenticated
  USING (public.can_access_candidate_base(base_id))
  WITH CHECK (public.can_access_candidate_base(base_id));

CREATE TABLE IF NOT EXISTS public.candidate_interactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  candidate_id UUID NOT NULL REFERENCES public.candidates(id) ON DELETE CASCADE,
  company_id UUID NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  type TEXT NOT NULL,
  actor_id UUID NOT NULL,
  actor_name TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  stage TEXT,
  from_stage TEXT,
  to_stage TEXT,
  target_stage TEXT,
  from_base TEXT,
  to_base TEXT,
  details TEXT,
  comment_id UUID,
  content TEXT
);

ALTER TABLE public.candidate_interactions ENABLE ROW LEVEL SECURITY;

CREATE INDEX IF NOT EXISTS idx_candidate_interactions_candidate_created
  ON public.candidate_interactions (candidate_id, created_at DESC);

DROP POLICY IF EXISTS candidate_interactions_select ON public.candidate_interactions;
CREATE POLICY candidate_interactions_select ON public.candidate_interactions
  FOR SELECT TO authenticated
  USING (
    company_id = public.current_user_company_id()
    AND EXISTS (
      SELECT 1 FROM public.candidates c
       WHERE c.id = candidate_id
         AND c.company_id = company_id
    )
  );

DROP POLICY IF EXISTS candidate_interactions_insert ON public.candidate_interactions;
CREATE POLICY candidate_interactions_insert ON public.candidate_interactions
  FOR INSERT TO authenticated
  WITH CHECK (
    company_id = public.current_user_company_id()
    AND actor_id = auth.uid()
    AND EXISTS (
      SELECT 1 FROM public.candidates c
       WHERE c.id = candidate_id
         AND c.company_id = company_id
    )
  );

-- The "Created" stage is the default stage for newly created candidates.
INSERT INTO public.candidate_stages (id, company_id, name, sort_order)
VALUES ('00000000-0000-4000-8000-000000000211', '00000000-0000-4000-8000-000000000001', 'Created', 0)
ON CONFLICT (company_id, name) DO NOTHING;
