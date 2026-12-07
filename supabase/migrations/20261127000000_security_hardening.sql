-- Security hardening — forward-only fixes for earlier migrations
-- Removes temporary pre-auth anon access, scopes applications to company/role,
-- protects user security fields, and tightens recruitment write policies.

-- ---------------------------------------------------------------------------
-- 1. Drop temporary anon policies from recruitment_pre_auth_access
-- ---------------------------------------------------------------------------

DROP POLICY IF EXISTS candidate_sources_anon_dev ON public.candidate_sources;
DROP POLICY IF EXISTS candidate_stages_anon_dev ON public.candidate_stages;
DROP POLICY IF EXISTS vacancies_anon_dev ON public.vacancies;
DROP POLICY IF EXISTS candidates_anon_dev ON public.candidates;
DROP POLICY IF EXISTS candidate_documents_anon_dev ON public.candidate_documents;
DROP POLICY IF EXISTS candidate_notes_anon_dev ON public.candidate_notes;
DROP POLICY IF EXISTS pipeline_history_anon_dev ON public.pipeline_history;
DROP POLICY IF EXISTS candidate_status_history_anon_dev ON public.candidate_status_history;
DROP POLICY IF EXISTS users_anon_dev_select ON public.users;
DROP POLICY IF EXISTS companies_anon_dev_select ON public.companies;
DROP POLICY IF EXISTS departments_anon_dev_select ON public.departments;

-- ---------------------------------------------------------------------------
-- 2. Applications: company-scoped, non-deleted, role-aware access
-- ---------------------------------------------------------------------------

ALTER TABLE public.applications
  ADD COLUMN IF NOT EXISTS company_id UUID DEFAULT '00000000-0000-4000-8000-000000000001',
  ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMPTZ;

-- Backfill rows created before company scoping existed.
UPDATE public.applications
   SET company_id = '00000000-0000-4000-8000-000000000001'
 WHERE company_id IS NULL;

DROP POLICY IF EXISTS applications_anon_dev ON public.applications;
DROP POLICY IF EXISTS applications_authenticated ON public.applications;

CREATE POLICY applications_select_scoped ON public.applications
  FOR SELECT TO authenticated
  USING (
    deleted_at IS NULL
    AND company_id = public.current_user_company_id()
    AND (
      public.is_admin()
      OR public.is_super_admin()
      OR public.is_team_lead()
      OR owner_id = auth.uid()
    )
  );

CREATE POLICY applications_insert_scoped ON public.applications
  FOR INSERT TO authenticated
  WITH CHECK (
    deleted_at IS NULL
    AND company_id = public.current_user_company_id()
    AND (
      public.is_admin()
      OR public.is_super_admin()
      OR public.is_team_lead()
      OR public.is_recruiter()
    )
  );

CREATE POLICY applications_update_scoped ON public.applications
  FOR UPDATE TO authenticated
  USING (
    deleted_at IS NULL
    AND company_id = public.current_user_company_id()
    AND (
      public.is_admin()
      OR public.is_super_admin()
      OR public.is_team_lead()
      OR owner_id = auth.uid()
    )
  )
  WITH CHECK (
    deleted_at IS NULL
    AND company_id = public.current_user_company_id()
    AND (
      public.is_admin()
      OR public.is_super_admin()
      OR public.is_team_lead()
      OR owner_id = auth.uid()
    )
  );

CREATE POLICY applications_delete_admin ON public.applications
  FOR DELETE TO authenticated
  USING (
    deleted_at IS NULL
    AND company_id = public.current_user_company_id()
    AND (public.is_admin() OR public.is_super_admin())
  );

-- ---------------------------------------------------------------------------
-- 3. Users: self-service updates cannot change security fields
-- ---------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.protect_user_security_fields()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT public.can_manage_users()
     AND (
       NEW.role_id IS DISTINCT FROM OLD.role_id
       OR NEW.company_id IS DISTINCT FROM OLD.company_id
       OR NEW.is_active IS DISTINCT FROM OLD.is_active
       OR NEW.manager_id IS DISTINCT FROM OLD.manager_id
     )
  THEN
    RAISE EXCEPTION 'Security fields can only be changed by user administrators';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_protect_user_security_fields ON public.users;
CREATE TRIGGER trg_protect_user_security_fields
  BEFORE UPDATE ON public.users
  FOR EACH ROW
  EXECUTE FUNCTION public.protect_user_security_fields();

DROP POLICY IF EXISTS users_update_self ON public.users;
CREATE POLICY users_update_self ON public.users
  FOR UPDATE TO authenticated
  USING (id = auth.uid() AND deleted_at IS NULL)
  WITH CHECK (
    id = auth.uid()
    AND deleted_at IS NULL
    AND company_id = public.current_user_company_id()
  );

-- ---------------------------------------------------------------------------
-- 4. Tighten overbroad recruitment write policies
-- ---------------------------------------------------------------------------

DROP POLICY IF EXISTS candidates_update_assigned ON public.candidates;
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
    deleted_at IS NULL
    AND company_id = public.current_user_company_id()
    AND (
      public.is_admin()
      OR public.is_super_admin()
      OR public.is_team_lead()
      OR recruiter_id = auth.uid()
    )
  );

-- candidate_notes has no company_id; scope through its parent candidate.
DROP POLICY IF EXISTS candidate_notes_delete ON public.candidate_notes;
CREATE POLICY candidate_notes_delete ON public.candidate_notes
  FOR DELETE TO authenticated
  USING (
    (user_id = auth.uid() OR public.is_admin() OR public.is_super_admin())
    AND EXISTS (
      SELECT 1
      FROM public.candidates c
      WHERE c.id = candidate_notes.candidate_id
        AND c.company_id = public.current_user_company_id()
    )
  );

-- candidate_status_history has no company_id; scope through its parent candidate.
DROP POLICY IF EXISTS candidate_status_history_delete_admin ON public.candidate_status_history;
CREATE POLICY candidate_status_history_delete_admin ON public.candidate_status_history
  FOR DELETE TO authenticated
  USING (
    (public.is_admin() OR public.is_super_admin())
    AND EXISTS (
      SELECT 1
      FROM public.candidates c
      WHERE c.id = candidate_status_history.candidate_id
        AND c.company_id = public.current_user_company_id()
    )
  );
