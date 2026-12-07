-- Sprint 21C — Core database architecture (companies, roles, departments, users, hiring_managers)
-- No candidate/vacancy data. RLS enabled. Soft delete via deleted_at.

-- ---------------------------------------------------------------------------
-- Extensions & shared utilities
-- ---------------------------------------------------------------------------

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- ---------------------------------------------------------------------------
-- 1. companies
-- ---------------------------------------------------------------------------

CREATE TABLE public.companies (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name       TEXT NOT NULL,
  logo_url   TEXT,
  timezone   TEXT NOT NULL DEFAULT 'UTC',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  deleted_at TIMESTAMPTZ
);

CREATE INDEX idx_companies_deleted_at ON public.companies (deleted_at);
CREATE INDEX idx_companies_active ON public.companies (id) WHERE deleted_at IS NULL;

CREATE TRIGGER trg_companies_updated_at
  BEFORE UPDATE ON public.companies
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- ---------------------------------------------------------------------------
-- 2. roles
-- ---------------------------------------------------------------------------

CREATE TABLE public.roles (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name       TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  deleted_at TIMESTAMPTZ,
  CONSTRAINT roles_name_unique UNIQUE (name)
);

CREATE INDEX idx_roles_deleted_at ON public.roles (deleted_at);
CREATE INDEX idx_roles_active ON public.roles (id) WHERE deleted_at IS NULL;

CREATE TRIGGER trg_roles_updated_at
  BEFORE UPDATE ON public.roles
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- ---------------------------------------------------------------------------
-- 3. departments
-- ---------------------------------------------------------------------------

CREATE TABLE public.departments (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES public.companies (id) ON DELETE RESTRICT,
  name       TEXT NOT NULL,
  color      TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  deleted_at TIMESTAMPTZ,
  CONSTRAINT departments_company_name_unique UNIQUE (company_id, name)
);

CREATE INDEX idx_departments_company_id ON public.departments (company_id);
CREATE INDEX idx_departments_deleted_at ON public.departments (deleted_at);
CREATE INDEX idx_departments_active ON public.departments (company_id) WHERE deleted_at IS NULL;

CREATE TRIGGER trg_departments_updated_at
  BEFORE UPDATE ON public.departments
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- ---------------------------------------------------------------------------
-- 4. users
-- ---------------------------------------------------------------------------

CREATE TABLE public.users (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id    UUID NOT NULL REFERENCES public.companies (id) ON DELETE RESTRICT,
  role_id       UUID NOT NULL REFERENCES public.roles (id) ON DELETE RESTRICT,
  department_id UUID REFERENCES public.departments (id) ON DELETE SET NULL,
  manager_id    UUID REFERENCES public.users (id) ON DELETE SET NULL,
  first_name    TEXT NOT NULL,
  last_name     TEXT NOT NULL,
  email         TEXT NOT NULL,
  phone         TEXT,
  avatar_url    TEXT,
  is_active     BOOLEAN NOT NULL DEFAULT true,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  deleted_at    TIMESTAMPTZ,
  CONSTRAINT users_email_unique UNIQUE (email)
);

CREATE INDEX idx_users_company_id ON public.users (company_id);
CREATE INDEX idx_users_role_id ON public.users (role_id);
CREATE INDEX idx_users_department_id ON public.users (department_id);
CREATE INDEX idx_users_manager_id ON public.users (manager_id);
CREATE INDEX idx_users_email ON public.users (email);
CREATE INDEX idx_users_is_active ON public.users (is_active);
CREATE INDEX idx_users_deleted_at ON public.users (deleted_at);
CREATE INDEX idx_users_active_company ON public.users (company_id) WHERE deleted_at IS NULL;

CREATE TRIGGER trg_users_updated_at
  BEFORE UPDATE ON public.users
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- ---------------------------------------------------------------------------
-- 5. hiring_managers
-- ---------------------------------------------------------------------------

CREATE TABLE public.hiring_managers (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id    UUID NOT NULL REFERENCES public.companies (id) ON DELETE RESTRICT,
  department_id UUID REFERENCES public.departments (id) ON DELETE SET NULL,
  name          TEXT NOT NULL,
  email         TEXT,
  phone         TEXT,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  deleted_at    TIMESTAMPTZ
);

CREATE INDEX idx_hiring_managers_company_id ON public.hiring_managers (company_id);
CREATE INDEX idx_hiring_managers_department_id ON public.hiring_managers (department_id);
CREATE INDEX idx_hiring_managers_email ON public.hiring_managers (email);
CREATE INDEX idx_hiring_managers_deleted_at ON public.hiring_managers (deleted_at);
CREATE INDEX idx_hiring_managers_active ON public.hiring_managers (company_id) WHERE deleted_at IS NULL;

CREATE TRIGGER trg_hiring_managers_updated_at
  BEFORE UPDATE ON public.hiring_managers
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- ---------------------------------------------------------------------------
-- RLS helper functions (company-scoped, role-aware)
-- ---------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.current_user_company_id()
RETURNS UUID
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT u.company_id
  FROM public.users u
  WHERE u.id = auth.uid()
    AND u.deleted_at IS NULL
    AND u.is_active = true;
$$;

CREATE OR REPLACE FUNCTION public.current_user_role_name()
RETURNS TEXT
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT r.name
  FROM public.users u
  INNER JOIN public.roles r ON r.id = u.role_id
  WHERE u.id = auth.uid()
    AND u.deleted_at IS NULL
    AND r.deleted_at IS NULL;
$$;

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT public.current_user_role_name() = 'Admin';
$$;

CREATE OR REPLACE FUNCTION public.is_team_lead()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT public.current_user_role_name() = 'Team Lead';
$$;

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------

ALTER TABLE public.companies ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.departments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hiring_managers ENABLE ROW LEVEL SECURITY;

-- companies
CREATE POLICY companies_select_company ON public.companies
  FOR SELECT TO authenticated
  USING (
    deleted_at IS NULL
    AND id = public.current_user_company_id()
  );

CREATE POLICY companies_update_admin ON public.companies
  FOR UPDATE TO authenticated
  USING (
    deleted_at IS NULL
    AND id = public.current_user_company_id()
    AND public.is_admin()
  )
  WITH CHECK (
    deleted_at IS NULL
    AND id = public.current_user_company_id()
    AND public.is_admin()
  );

-- roles (reference data — readable by all authenticated users)
CREATE POLICY roles_select_authenticated ON public.roles
  FOR SELECT TO authenticated
  USING (deleted_at IS NULL);

CREATE POLICY roles_modify_admin ON public.roles
  FOR ALL TO authenticated
  USING (public.is_admin() AND deleted_at IS NULL)
  WITH CHECK (public.is_admin() AND deleted_at IS NULL);

-- departments
CREATE POLICY departments_select_company ON public.departments
  FOR SELECT TO authenticated
  USING (
    deleted_at IS NULL
    AND company_id = public.current_user_company_id()
  );

CREATE POLICY departments_insert_admin ON public.departments
  FOR INSERT TO authenticated
  WITH CHECK (
    company_id = public.current_user_company_id()
    AND public.is_admin()
  );

CREATE POLICY departments_update_admin ON public.departments
  FOR UPDATE TO authenticated
  USING (
    deleted_at IS NULL
    AND company_id = public.current_user_company_id()
    AND public.is_admin()
  )
  WITH CHECK (
    company_id = public.current_user_company_id()
    AND public.is_admin()
  );

CREATE POLICY departments_delete_admin ON public.departments
  FOR DELETE TO authenticated
  USING (
    company_id = public.current_user_company_id()
    AND public.is_admin()
  );

-- users
CREATE POLICY users_select_company ON public.users
  FOR SELECT TO authenticated
  USING (
    deleted_at IS NULL
    AND company_id = public.current_user_company_id()
  );

CREATE POLICY users_select_self ON public.users
  FOR SELECT TO authenticated
  USING (id = auth.uid() AND deleted_at IS NULL);

CREATE POLICY users_update_self ON public.users
  FOR UPDATE TO authenticated
  USING (id = auth.uid() AND deleted_at IS NULL)
  WITH CHECK (id = auth.uid() AND deleted_at IS NULL);

CREATE POLICY users_insert_admin ON public.users
  FOR INSERT TO authenticated
  WITH CHECK (
    company_id = public.current_user_company_id()
    AND public.is_admin()
  );

CREATE POLICY users_update_admin ON public.users
  FOR UPDATE TO authenticated
  USING (
    deleted_at IS NULL
    AND company_id = public.current_user_company_id()
    AND public.is_admin()
  )
  WITH CHECK (
    company_id = public.current_user_company_id()
    AND public.is_admin()
  );

CREATE POLICY users_delete_admin ON public.users
  FOR DELETE TO authenticated
  USING (
    company_id = public.current_user_company_id()
    AND public.is_admin()
  );

-- hiring_managers
CREATE POLICY hiring_managers_select_company ON public.hiring_managers
  FOR SELECT TO authenticated
  USING (
    deleted_at IS NULL
    AND company_id = public.current_user_company_id()
  );

CREATE POLICY hiring_managers_insert_admin ON public.hiring_managers
  FOR INSERT TO authenticated
  WITH CHECK (
    company_id = public.current_user_company_id()
    AND public.is_admin()
  );

CREATE POLICY hiring_managers_update_admin ON public.hiring_managers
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

CREATE POLICY hiring_managers_delete_admin ON public.hiring_managers
  FOR DELETE TO authenticated
  USING (
    company_id = public.current_user_company_id()
    AND public.is_admin()
  );

-- ---------------------------------------------------------------------------
-- Seed data: default company + roles
-- ---------------------------------------------------------------------------

INSERT INTO public.companies (id, name, timezone)
VALUES (
  '00000000-0000-4000-8000-000000000001',
  'Default Company',
  'UTC'
);

INSERT INTO public.roles (id, name)
VALUES
  ('00000000-0000-4000-8000-000000000010', 'Admin'),
  ('00000000-0000-4000-8000-000000000011', 'Team Lead'),
  ('00000000-0000-4000-8000-000000000012', 'Recruiter');
