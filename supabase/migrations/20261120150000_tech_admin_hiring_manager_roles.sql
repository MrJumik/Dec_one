-- Stage 1 — Tech Admin and Hiring Manager account types

INSERT INTO public.roles (id, name)
VALUES
  ('00000000-0000-4000-8000-000000000013', 'Tech Admin'),
  ('00000000-0000-4000-8000-000000000014', 'Hiring Manager')
ON CONFLICT (name) DO NOTHING;

CREATE OR REPLACE FUNCTION public.is_tech_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT public.current_user_role_name() = 'Tech Admin';
$$;

CREATE OR REPLACE FUNCTION public.is_hiring_manager()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT public.current_user_role_name() = 'Hiring Manager';
$$;

CREATE OR REPLACE FUNCTION public.can_manage_users()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT public.is_admin() OR public.is_tech_admin();
$$;

DROP POLICY IF EXISTS roles_modify_admin ON public.roles;
CREATE POLICY roles_modify_admin ON public.roles
  FOR ALL TO authenticated
  USING (public.can_manage_users() AND deleted_at IS NULL)
  WITH CHECK (public.can_manage_users() AND deleted_at IS NULL);

DROP POLICY IF EXISTS users_insert_admin ON public.users;
CREATE POLICY users_insert_admin ON public.users
  FOR INSERT TO authenticated
  WITH CHECK (
    company_id = public.current_user_company_id()
    AND public.can_manage_users()
  );

DROP POLICY IF EXISTS users_update_admin ON public.users;
CREATE POLICY users_update_admin ON public.users
  FOR UPDATE TO authenticated
  USING (
    deleted_at IS NULL
    AND company_id = public.current_user_company_id()
    AND public.can_manage_users()
  )
  WITH CHECK (
    company_id = public.current_user_company_id()
    AND public.can_manage_users()
  );

DROP POLICY IF EXISTS users_delete_admin ON public.users;
CREATE POLICY users_delete_admin ON public.users
  FOR DELETE TO authenticated
  USING (
    company_id = public.current_user_company_id()
    AND public.can_manage_users()
  );
