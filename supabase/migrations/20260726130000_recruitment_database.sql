-- Sprint 21D — Recruitment database (sources, stages, vacancies, candidates, documents, notes, history)
-- Depends on: 20260726120000_core_database.sql
-- No UI/store migration. RLS enabled. Company-scoped access.

-- ---------------------------------------------------------------------------
-- Helper: recruiter role check
-- ---------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.is_recruiter()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT public.current_user_role_name() = 'Recruiter';
$$;

-- Default company seed id from core migration
-- '00000000-0000-4000-8000-000000000001'

-- ---------------------------------------------------------------------------
-- 1. candidate_sources
-- ---------------------------------------------------------------------------

CREATE TABLE public.candidate_sources (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES public.companies (id) ON DELETE RESTRICT,
  name       TEXT NOT NULL,
  icon       TEXT,
  color      TEXT,
  is_active  BOOLEAN NOT NULL DEFAULT true,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  deleted_at TIMESTAMPTZ,
  CONSTRAINT candidate_sources_company_name_unique UNIQUE (company_id, name)
);

CREATE INDEX idx_candidate_sources_company_id ON public.candidate_sources (company_id);
CREATE INDEX idx_candidate_sources_sort_order ON public.candidate_sources (company_id, sort_order);
CREATE INDEX idx_candidate_sources_active ON public.candidate_sources (company_id)
  WHERE deleted_at IS NULL AND is_active = true;

CREATE TRIGGER trg_candidate_sources_updated_at
  BEFORE UPDATE ON public.candidate_sources
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- ---------------------------------------------------------------------------
-- 2. candidate_stages
-- ---------------------------------------------------------------------------

CREATE TABLE public.candidate_stages (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES public.companies (id) ON DELETE RESTRICT,
  name       TEXT NOT NULL,
  color      TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  deleted_at TIMESTAMPTZ,
  CONSTRAINT candidate_stages_company_name_unique UNIQUE (company_id, name)
);

CREATE INDEX idx_candidate_stages_company_id ON public.candidate_stages (company_id);
CREATE INDEX idx_candidate_stages_sort_order ON public.candidate_stages (company_id, sort_order);
CREATE INDEX idx_candidate_stages_active ON public.candidate_stages (company_id)
  WHERE deleted_at IS NULL;

CREATE TRIGGER trg_candidate_stages_updated_at
  BEFORE UPDATE ON public.candidate_stages
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- ---------------------------------------------------------------------------
-- 3. vacancies
-- ---------------------------------------------------------------------------

CREATE TABLE public.vacancies (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id        UUID NOT NULL REFERENCES public.companies (id) ON DELETE RESTRICT,
  department_id     UUID REFERENCES public.departments (id) ON DELETE SET NULL,
  hiring_manager_id UUID REFERENCES public.hiring_managers (id) ON DELETE SET NULL,
  title             TEXT NOT NULL,
  description       TEXT,
  salary_from       NUMERIC(12, 2),
  salary_to         NUMERIC(12, 2),
  headcount         INTEGER NOT NULL DEFAULT 1 CHECK (headcount >= 0),
  filled_positions  INTEGER NOT NULL DEFAULT 0 CHECK (filled_positions >= 0),
  deadline          DATE,
  priority          TEXT NOT NULL DEFAULT 'normal'
                    CHECK (priority IN ('low', 'normal', 'high', 'urgent')),
  status            TEXT NOT NULL DEFAULT 'open'
                    CHECK (status IN ('draft', 'open', 'on_hold', 'filled', 'closed', 'cancelled')),
  created_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
  deleted_at        TIMESTAMPTZ,
  CONSTRAINT vacancies_filled_lte_headcount CHECK (filled_positions <= headcount)
);

CREATE INDEX idx_vacancies_company_id ON public.vacancies (company_id);
CREATE INDEX idx_vacancies_department_id ON public.vacancies (department_id);
CREATE INDEX idx_vacancies_hiring_manager_id ON public.vacancies (hiring_manager_id);
CREATE INDEX idx_vacancies_status ON public.vacancies (company_id, status);
CREATE INDEX idx_vacancies_priority ON public.vacancies (company_id, priority);
CREATE INDEX idx_vacancies_deadline ON public.vacancies (deadline);
CREATE INDEX idx_vacancies_active ON public.vacancies (company_id) WHERE deleted_at IS NULL;

CREATE TRIGGER trg_vacancies_updated_at
  BEFORE UPDATE ON public.vacancies
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- ---------------------------------------------------------------------------
-- 4. candidates
-- ---------------------------------------------------------------------------

CREATE TABLE public.candidates (
  id                 UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id         UUID NOT NULL REFERENCES public.companies (id) ON DELETE RESTRICT,
  vacancy_id         UUID REFERENCES public.vacancies (id) ON DELETE SET NULL,
  stage_id           UUID REFERENCES public.candidate_stages (id) ON DELETE SET NULL,
  source_id          UUID REFERENCES public.candidate_sources (id) ON DELETE SET NULL,
  recruiter_id       UUID REFERENCES public.users (id) ON DELETE SET NULL,
  first_name         TEXT NOT NULL,
  last_name          TEXT NOT NULL,
  phone              TEXT,
  email              TEXT,
  telegram           TEXT,
  linkedin           TEXT,
  city               TEXT,
  salary_expectation NUMERIC(12, 2),
  referred_by        TEXT,
  security_status    TEXT NOT NULL DEFAULT 'pending'
                     CHECK (security_status IN ('pending', 'in_progress', 'passed', 'failed', 'not_required')),
  risk_level         TEXT NOT NULL DEFAULT 'not_risky'
                     CHECK (risk_level IN ('not_risky', 'moderate', 'high')),
  notes              TEXT,
  created_at         TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at         TIMESTAMPTZ NOT NULL DEFAULT now(),
  deleted_at         TIMESTAMPTZ
);

CREATE INDEX idx_candidates_company_id ON public.candidates (company_id);
CREATE INDEX idx_candidates_phone ON public.candidates (phone);
CREATE INDEX idx_candidates_email ON public.candidates (email);
CREATE INDEX idx_candidates_vacancy_id ON public.candidates (vacancy_id);
CREATE INDEX idx_candidates_stage_id ON public.candidates (stage_id);
CREATE INDEX idx_candidates_source_id ON public.candidates (source_id);
CREATE INDEX idx_candidates_recruiter_id ON public.candidates (recruiter_id);
CREATE INDEX idx_candidates_deleted_at ON public.candidates (deleted_at);
CREATE INDEX idx_candidates_active ON public.candidates (company_id) WHERE deleted_at IS NULL;
CREATE INDEX idx_candidates_company_stage ON public.candidates (company_id, stage_id)
  WHERE deleted_at IS NULL;

CREATE TRIGGER trg_candidates_updated_at
  BEFORE UPDATE ON public.candidates
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- ---------------------------------------------------------------------------
-- 5. candidate_documents
-- ---------------------------------------------------------------------------

CREATE TABLE public.candidate_documents (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  candidate_id UUID NOT NULL REFERENCES public.candidates (id) ON DELETE CASCADE,
  file_name    TEXT NOT NULL,
  storage_path TEXT NOT NULL,
  file_type    TEXT,
  uploaded_by  UUID REFERENCES public.users (id) ON DELETE SET NULL,
  uploaded_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  deleted_at   TIMESTAMPTZ
);

CREATE INDEX idx_candidate_documents_candidate_id ON public.candidate_documents (candidate_id);
CREATE INDEX idx_candidate_documents_uploaded_by ON public.candidate_documents (uploaded_by);
CREATE INDEX idx_candidate_documents_active ON public.candidate_documents (candidate_id)
  WHERE deleted_at IS NULL;

-- ---------------------------------------------------------------------------
-- 6. candidate_notes
-- ---------------------------------------------------------------------------

CREATE TABLE public.candidate_notes (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  candidate_id UUID NOT NULL REFERENCES public.candidates (id) ON DELETE CASCADE,
  user_id      UUID NOT NULL REFERENCES public.users (id) ON DELETE RESTRICT,
  content      TEXT NOT NULL,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  deleted_at   TIMESTAMPTZ
);

CREATE INDEX idx_candidate_notes_candidate_id ON public.candidate_notes (candidate_id);
CREATE INDEX idx_candidate_notes_user_id ON public.candidate_notes (user_id);
CREATE INDEX idx_candidate_notes_created_at ON public.candidate_notes (candidate_id, created_at DESC);

CREATE TRIGGER trg_candidate_notes_updated_at
  BEFORE UPDATE ON public.candidate_notes
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- ---------------------------------------------------------------------------
-- 7. pipeline_history
-- ---------------------------------------------------------------------------

CREATE TABLE public.pipeline_history (
  id                       UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  candidate_id             UUID NOT NULL REFERENCES public.candidates (id) ON DELETE CASCADE,
  from_stage_id            UUID REFERENCES public.candidate_stages (id) ON DELETE SET NULL,
  to_stage_id              UUID NOT NULL REFERENCES public.candidate_stages (id) ON DELETE RESTRICT,
  changed_by               UUID REFERENCES public.users (id) ON DELETE SET NULL,
  changed_at               TIMESTAMPTZ NOT NULL DEFAULT now(),
  duration_previous_stage  INTERVAL
);

CREATE INDEX idx_pipeline_history_candidate_id ON public.pipeline_history (candidate_id);
CREATE INDEX idx_pipeline_history_changed_at ON public.pipeline_history (candidate_id, changed_at DESC);
CREATE INDEX idx_pipeline_history_to_stage_id ON public.pipeline_history (to_stage_id);
CREATE INDEX idx_pipeline_history_changed_by ON public.pipeline_history (changed_by);

-- ---------------------------------------------------------------------------
-- 8. candidate_status_history
-- ---------------------------------------------------------------------------

CREATE TABLE public.candidate_status_history (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  candidate_id UUID NOT NULL REFERENCES public.candidates (id) ON DELETE CASCADE,
  status       TEXT NOT NULL,
  reason       TEXT,
  changed_by   UUID REFERENCES public.users (id) ON DELETE SET NULL,
  changed_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_candidate_status_history_candidate_id ON public.candidate_status_history (candidate_id);
CREATE INDEX idx_candidate_status_history_changed_at ON public.candidate_status_history (candidate_id, changed_at DESC);
CREATE INDEX idx_candidate_status_history_status ON public.candidate_status_history (status);

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------

ALTER TABLE public.candidate_sources ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.candidate_stages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vacancies ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.candidates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.candidate_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.candidate_notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pipeline_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.candidate_status_history ENABLE ROW LEVEL SECURITY;

-- candidate_sources
CREATE POLICY candidate_sources_select_company ON public.candidate_sources
  FOR SELECT TO authenticated
  USING (
    deleted_at IS NULL
    AND company_id = public.current_user_company_id()
  );

CREATE POLICY candidate_sources_modify_admin ON public.candidate_sources
  FOR ALL TO authenticated
  USING (
    company_id = public.current_user_company_id()
    AND public.is_admin()
  )
  WITH CHECK (
    company_id = public.current_user_company_id()
    AND public.is_admin()
  );

-- candidate_stages
CREATE POLICY candidate_stages_select_company ON public.candidate_stages
  FOR SELECT TO authenticated
  USING (
    deleted_at IS NULL
    AND company_id = public.current_user_company_id()
  );

CREATE POLICY candidate_stages_modify_admin ON public.candidate_stages
  FOR ALL TO authenticated
  USING (
    company_id = public.current_user_company_id()
    AND public.is_admin()
  )
  WITH CHECK (
    company_id = public.current_user_company_id()
    AND public.is_admin()
  );

-- vacancies
CREATE POLICY vacancies_select_company ON public.vacancies
  FOR SELECT TO authenticated
  USING (
    deleted_at IS NULL
    AND company_id = public.current_user_company_id()
  );

CREATE POLICY vacancies_insert_leadership ON public.vacancies
  FOR INSERT TO authenticated
  WITH CHECK (
    company_id = public.current_user_company_id()
    AND (public.is_admin() OR public.is_team_lead())
  );

CREATE POLICY vacancies_update_leadership ON public.vacancies
  FOR UPDATE TO authenticated
  USING (
    deleted_at IS NULL
    AND company_id = public.current_user_company_id()
    AND (public.is_admin() OR public.is_team_lead())
  )
  WITH CHECK (
    company_id = public.current_user_company_id()
    AND (public.is_admin() OR public.is_team_lead())
  );

CREATE POLICY vacancies_delete_admin ON public.vacancies
  FOR DELETE TO authenticated
  USING (
    company_id = public.current_user_company_id()
    AND public.is_admin()
  );

-- candidates
CREATE POLICY candidates_select_company ON public.candidates
  FOR SELECT TO authenticated
  USING (
    deleted_at IS NULL
    AND company_id = public.current_user_company_id()
    AND (
      public.is_admin()
      OR public.is_team_lead()
      OR recruiter_id = auth.uid()
    )
  );

CREATE POLICY candidates_insert_company ON public.candidates
  FOR INSERT TO authenticated
  WITH CHECK (
    company_id = public.current_user_company_id()
    AND (
      public.is_admin()
      OR public.is_team_lead()
      OR public.is_recruiter()
    )
  );

CREATE POLICY candidates_update_assigned ON public.candidates
  FOR UPDATE TO authenticated
  USING (
    deleted_at IS NULL
    AND company_id = public.current_user_company_id()
    AND (
      public.is_admin()
      OR public.is_team_lead()
      OR recruiter_id = auth.uid()
    )
  )
  WITH CHECK (
    company_id = public.current_user_company_id()
  );

CREATE POLICY candidates_delete_admin ON public.candidates
  FOR DELETE TO authenticated
  USING (
    company_id = public.current_user_company_id()
    AND public.is_admin()
  );

-- candidate_documents (via candidate company scope)
CREATE POLICY candidate_documents_select ON public.candidate_documents
  FOR SELECT TO authenticated
  USING (
    deleted_at IS NULL
    AND EXISTS (
      SELECT 1
      FROM public.candidates c
      WHERE c.id = candidate_documents.candidate_id
        AND c.deleted_at IS NULL
        AND c.company_id = public.current_user_company_id()
        AND (
          public.is_admin()
          OR public.is_team_lead()
          OR c.recruiter_id = auth.uid()
        )
    )
  );

CREATE POLICY candidate_documents_insert ON public.candidate_documents
  FOR INSERT TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1
      FROM public.candidates c
      WHERE c.id = candidate_documents.candidate_id
        AND c.deleted_at IS NULL
        AND c.company_id = public.current_user_company_id()
        AND (
          public.is_admin()
          OR public.is_team_lead()
          OR c.recruiter_id = auth.uid()
        )
    )
  );

CREATE POLICY candidate_documents_update ON public.candidate_documents
  FOR UPDATE TO authenticated
  USING (
    deleted_at IS NULL
    AND EXISTS (
      SELECT 1
      FROM public.candidates c
      WHERE c.id = candidate_documents.candidate_id
        AND c.company_id = public.current_user_company_id()
        AND (
          public.is_admin()
          OR public.is_team_lead()
          OR c.recruiter_id = auth.uid()
        )
    )
  );

CREATE POLICY candidate_documents_delete_admin ON public.candidate_documents
  FOR DELETE TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.candidates c
      WHERE c.id = candidate_documents.candidate_id
        AND c.company_id = public.current_user_company_id()
        AND public.is_admin()
    )
  );

-- candidate_notes
CREATE POLICY candidate_notes_select ON public.candidate_notes
  FOR SELECT TO authenticated
  USING (
    deleted_at IS NULL
    AND EXISTS (
      SELECT 1
      FROM public.candidates c
      WHERE c.id = candidate_notes.candidate_id
        AND c.deleted_at IS NULL
        AND c.company_id = public.current_user_company_id()
        AND (
          public.is_admin()
          OR public.is_team_lead()
          OR c.recruiter_id = auth.uid()
        )
    )
  );

CREATE POLICY candidate_notes_insert ON public.candidate_notes
  FOR INSERT TO authenticated
  WITH CHECK (
    user_id = auth.uid()
    AND EXISTS (
      SELECT 1
      FROM public.candidates c
      WHERE c.id = candidate_notes.candidate_id
        AND c.deleted_at IS NULL
        AND c.company_id = public.current_user_company_id()
        AND (
          public.is_admin()
          OR public.is_team_lead()
          OR c.recruiter_id = auth.uid()
        )
    )
  );

CREATE POLICY candidate_notes_update_own ON public.candidate_notes
  FOR UPDATE TO authenticated
  USING (
    deleted_at IS NULL
    AND user_id = auth.uid()
  )
  WITH CHECK (user_id = auth.uid());

CREATE POLICY candidate_notes_delete ON public.candidate_notes
  FOR DELETE TO authenticated
  USING (
    user_id = auth.uid()
    OR public.is_admin()
  );

-- pipeline_history
CREATE POLICY pipeline_history_select ON public.pipeline_history
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.candidates c
      WHERE c.id = pipeline_history.candidate_id
        AND c.deleted_at IS NULL
        AND c.company_id = public.current_user_company_id()
        AND (
          public.is_admin()
          OR public.is_team_lead()
          OR c.recruiter_id = auth.uid()
        )
    )
  );

CREATE POLICY pipeline_history_insert ON public.pipeline_history
  FOR INSERT TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1
      FROM public.candidates c
      WHERE c.id = pipeline_history.candidate_id
        AND c.deleted_at IS NULL
        AND c.company_id = public.current_user_company_id()
        AND (
          public.is_admin()
          OR public.is_team_lead()
          OR c.recruiter_id = auth.uid()
        )
    )
  );

-- pipeline_history is append-only for non-admins
CREATE POLICY pipeline_history_delete_admin ON public.pipeline_history
  FOR DELETE TO authenticated
  USING (public.is_admin());

-- candidate_status_history
CREATE POLICY candidate_status_history_select ON public.candidate_status_history
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.candidates c
      WHERE c.id = candidate_status_history.candidate_id
        AND c.deleted_at IS NULL
        AND c.company_id = public.current_user_company_id()
        AND (
          public.is_admin()
          OR public.is_team_lead()
          OR c.recruiter_id = auth.uid()
        )
    )
  );

CREATE POLICY candidate_status_history_insert ON public.candidate_status_history
  FOR INSERT TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1
      FROM public.candidates c
      WHERE c.id = candidate_status_history.candidate_id
        AND c.deleted_at IS NULL
        AND c.company_id = public.current_user_company_id()
        AND (
          public.is_admin()
          OR public.is_team_lead()
          OR c.recruiter_id = auth.uid()
        )
    )
  );

CREATE POLICY candidate_status_history_delete_admin ON public.candidate_status_history
  FOR DELETE TO authenticated
  USING (public.is_admin());

-- ---------------------------------------------------------------------------
-- Seed: candidate_sources & candidate_stages (Default Company)
-- ---------------------------------------------------------------------------

INSERT INTO public.candidate_sources (id, company_id, name, sort_order, is_active)
VALUES
  ('00000000-0000-4000-8000-000000000101', '00000000-0000-4000-8000-000000000001', 'Work.ua',       1,  true),
  ('00000000-0000-4000-8000-000000000102', '00000000-0000-4000-8000-000000000001', 'LinkedIn',      2,  true),
  ('00000000-0000-4000-8000-000000000103', '00000000-0000-4000-8000-000000000001', 'Djinni',        3,  true),
  ('00000000-0000-4000-8000-000000000104', '00000000-0000-4000-8000-000000000001', 'DOU',           4,  true),
  ('00000000-0000-4000-8000-000000000105', '00000000-0000-4000-8000-000000000001', 'Telegram',      5,  true),
  ('00000000-0000-4000-8000-000000000106', '00000000-0000-4000-8000-000000000001', 'Referral',      6,  true),
  ('00000000-0000-4000-8000-000000000107', '00000000-0000-4000-8000-000000000001', 'Google Form',   7,  true),
  ('00000000-0000-4000-8000-000000000108', '00000000-0000-4000-8000-000000000001', 'Manual',        8,  true),
  ('00000000-0000-4000-8000-000000000109', '00000000-0000-4000-8000-000000000001', 'OLX',           9,  true),
  ('00000000-0000-4000-8000-000000000110', '00000000-0000-4000-8000-000000000001', 'Lobby X',       10, true),
  ('00000000-0000-4000-8000-000000000111', '00000000-0000-4000-8000-000000000001', 'Other',         11, true);

INSERT INTO public.candidate_stages (id, company_id, name, sort_order, color)
VALUES
  ('00000000-0000-4000-8000-000000000201', '00000000-0000-4000-8000-000000000001', 'Applied',              1,  '#6366f1'),
  ('00000000-0000-4000-8000-000000000202', '00000000-0000-4000-8000-000000000001', 'Phone Screen',         2,  '#8b5cf6'),
  ('00000000-0000-4000-8000-000000000203', '00000000-0000-4000-8000-000000000001', 'Interview',            3,  '#a855f7'),
  ('00000000-0000-4000-8000-000000000204', '00000000-0000-4000-8000-000000000001', 'Technical Interview',  4,  '#d946ef'),
  ('00000000-0000-4000-8000-000000000205', '00000000-0000-4000-8000-000000000001', 'Security Check',       5,  '#f59e0b'),
  ('00000000-0000-4000-8000-000000000206', '00000000-0000-4000-8000-000000000001', 'Offer',                6,  '#10b981'),
  ('00000000-0000-4000-8000-000000000207', '00000000-0000-4000-8000-000000000001', 'Onboarding',           7,  '#06b6d4'),
  ('00000000-0000-4000-8000-000000000208', '00000000-0000-4000-8000-000000000001', 'Hired',                8,  '#22c55e'),
  ('00000000-0000-4000-8000-000000000209', '00000000-0000-4000-8000-000000000001', 'Rejected',             9,  '#ef4444'),
  ('00000000-0000-4000-8000-000000000210', '00000000-0000-4000-8000-000000000001', 'Archived',             10, '#64748b');
