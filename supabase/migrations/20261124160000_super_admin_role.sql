-- Super Administrator protected system role

-- The stable role UUID from the original Tech Admin seed is reused so existing
-- user assignments keep working after the display-name/slug rename.
UPDATE public.roles
SET name = 'Super Administrator',
    updated_at = now()
WHERE id = '00000000-0000-4000-8000-000000000013'
   OR name = 'Tech Admin';

CREATE OR REPLACE FUNCTION public.current_user_role_id()
RETURNS UUID
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT u.role_id
  FROM public.users u
  WHERE u.id = auth.uid()
    AND u.deleted_at IS NULL
    AND u.is_active = true;
$$;

CREATE OR REPLACE FUNCTION public.is_super_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT public.current_user_role_id() = '00000000-0000-4000-8000-000000000013';
$$;

-- Backwards-compatible alias for existing policies that still call the old name.
CREATE OR REPLACE FUNCTION public.is_tech_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT public.is_super_admin();
$$;

CREATE OR REPLACE FUNCTION public.can_manage_users()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT public.is_admin() OR public.is_super_admin();
$$;

CREATE OR REPLACE FUNCTION public.protect_super_admin_role()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF OLD.id = '00000000-0000-4000-8000-000000000013' AND NOT public.is_super_admin() THEN
    RAISE EXCEPTION 'Super Administrator role is protected';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_protect_super_admin_role ON public.roles;
CREATE TRIGGER trg_protect_super_admin_role
  BEFORE UPDATE OR DELETE ON public.roles
  FOR EACH ROW
  EXECUTE FUNCTION public.protect_super_admin_role();

CREATE OR REPLACE FUNCTION public.protect_super_admin_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF OLD.role_id = '00000000-0000-4000-8000-000000000013' THEN
    IF TG_OP = 'DELETE' OR NEW.role_id <> OLD.role_id OR NEW.is_active = false THEN
      RAISE EXCEPTION 'A Super Administrator cannot be deactivated, deleted, or demoted';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_protect_super_admin_user ON public.users;
CREATE TRIGGER trg_protect_super_admin_user
  BEFORE UPDATE OR DELETE ON public.users
  FOR EACH ROW
  EXECUTE FUNCTION public.protect_super_admin_user();
