-- Sprint 21E — Pre-auth recruitment access (temporary until Supabase Auth is wired)
-- Allows anon key CRUD on default company data during repository layer development.
-- Remove or replace these policies when authentication is implemented.

-- Default company from 21C seed
-- '00000000-0000-4000-8000-000000000001'

-- candidate_sources
CREATE POLICY candidate_sources_anon_dev ON public.candidate_sources
  FOR ALL TO anon
  USING (company_id = '00000000-0000-4000-8000-000000000001')
  WITH CHECK (company_id = '00000000-0000-4000-8000-000000000001');

-- candidate_stages
CREATE POLICY candidate_stages_anon_dev ON public.candidate_stages
  FOR ALL TO anon
  USING (company_id = '00000000-0000-4000-8000-000000000001')
  WITH CHECK (company_id = '00000000-0000-4000-8000-000000000001');

-- vacancies
CREATE POLICY vacancies_anon_dev ON public.vacancies
  FOR ALL TO anon
  USING (company_id = '00000000-0000-4000-8000-000000000001')
  WITH CHECK (company_id = '00000000-0000-4000-8000-000000000001');

-- candidates
CREATE POLICY candidates_anon_dev ON public.candidates
  FOR ALL TO anon
  USING (company_id = '00000000-0000-4000-8000-000000000001')
  WITH CHECK (company_id = '00000000-0000-4000-8000-000000000001');

-- candidate_documents
CREATE POLICY candidate_documents_anon_dev ON public.candidate_documents
  FOR ALL TO anon
  USING (
    EXISTS (
      SELECT 1 FROM public.candidates c
      WHERE c.id = candidate_id
        AND c.company_id = '00000000-0000-4000-8000-000000000001'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.candidates c
      WHERE c.id = candidate_id
        AND c.company_id = '00000000-0000-4000-8000-000000000001'
    )
  );

-- candidate_notes
CREATE POLICY candidate_notes_anon_dev ON public.candidate_notes
  FOR ALL TO anon
  USING (
    EXISTS (
      SELECT 1 FROM public.candidates c
      WHERE c.id = candidate_id
        AND c.company_id = '00000000-0000-4000-8000-000000000001'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.candidates c
      WHERE c.id = candidate_id
        AND c.company_id = '00000000-0000-4000-8000-000000000001'
    )
  );

-- pipeline_history
CREATE POLICY pipeline_history_anon_dev ON public.pipeline_history
  FOR ALL TO anon
  USING (
    EXISTS (
      SELECT 1 FROM public.candidates c
      WHERE c.id = candidate_id
        AND c.company_id = '00000000-0000-4000-8000-000000000001'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.candidates c
      WHERE c.id = candidate_id
        AND c.company_id = '00000000-0000-4000-8000-000000000001'
    )
  );

-- candidate_status_history
CREATE POLICY candidate_status_history_anon_dev ON public.candidate_status_history
  FOR ALL TO anon
  USING (
    EXISTS (
      SELECT 1 FROM public.candidates c
      WHERE c.id = candidate_id
        AND c.company_id = '00000000-0000-4000-8000-000000000001'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.candidates c
      WHERE c.id = candidate_id
        AND c.company_id = '00000000-0000-4000-8000-000000000001'
    )
  );

-- users (read-only for recruiter join on candidate list)
CREATE POLICY users_anon_dev_select ON public.users
  FOR SELECT TO anon
  USING (
    deleted_at IS NULL
    AND company_id = '00000000-0000-4000-8000-000000000001'
  );

-- companies (read-only for FK resolution)
CREATE POLICY companies_anon_dev_select ON public.companies
  FOR SELECT TO anon
  USING (
    deleted_at IS NULL
    AND id = '00000000-0000-4000-8000-000000000001'
  );

-- departments (read-only for vacancy joins)
CREATE POLICY departments_anon_dev_select ON public.departments
  FOR SELECT TO anon
  USING (
    deleted_at IS NULL
    AND company_id = '00000000-0000-4000-8000-000000000001'
  );
