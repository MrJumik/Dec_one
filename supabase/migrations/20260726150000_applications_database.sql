-- Applications inbox table
-- Depends on: users, candidates tables

CREATE TABLE public.applications (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at    TIMESTAMPTZ DEFAULT now(),
  full_name     TEXT NOT NULL,
  phone         TEXT,
  email         TEXT,
  vacancy       TEXT,
  source        TEXT DEFAULT 'Google Forms',
  questionnaire JSONB DEFAULT '{}'::jsonb,
  status        TEXT DEFAULT 'NEW',
  owner_id      UUID NULL REFERENCES public.users (id),
  candidate_id  UUID NULL REFERENCES public.candidates (id),
  imported_at   TIMESTAMPTZ DEFAULT now(),
  is_new        BOOLEAN DEFAULT true,
  resume_url    TEXT
);

CREATE INDEX idx_applications_phone ON public.applications (phone);
CREATE INDEX idx_applications_email ON public.applications (email);
CREATE INDEX idx_applications_status ON public.applications (status);
CREATE INDEX idx_applications_created_at ON public.applications (created_at);

ALTER TABLE public.applications ENABLE ROW LEVEL SECURITY;

CREATE POLICY applications_anon_dev ON public.applications
  FOR ALL TO anon
  USING (true)
  WITH CHECK (true);

CREATE POLICY applications_authenticated ON public.applications
  FOR ALL TO authenticated
  USING (true)
  WITH CHECK (true);
