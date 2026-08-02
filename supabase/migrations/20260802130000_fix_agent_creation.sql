-- Drop and recreate trigger safely
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  user_role_val public.user_role := 'CLIENT';
  meta_role text;
BEGIN
  meta_role := NEW.raw_user_meta_data->>'role';
  IF meta_role IN ('SUPER_ADMIN', 'AGENT', 'CLIENT') THEN
    user_role_val := meta_role::public.user_role;
  END IF;

  INSERT INTO public.profiles (id, email, full_name, role, agent_code, phone)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', split_part(COALESCE(NEW.email, 'user'), '@', 1)),
    user_role_val,
    NULLIF(NEW.raw_user_meta_data->>'agent_code', ''),
    NULLIF(NEW.raw_user_meta_data->>'phone', '')
  )
  ON CONFLICT (id) DO UPDATE SET
    email = COALESCE(EXCLUDED.email, public.profiles.email),
    full_name = COALESCE(EXCLUDED.full_name, public.profiles.full_name),
    role = EXCLUDED.role,
    agent_code = COALESCE(EXCLUDED.agent_code, public.profiles.agent_code),
    phone = COALESCE(EXCLUDED.phone, public.profiles.phone);

  RETURN NEW;
EXCEPTION WHEN OTHERS THEN
  -- Never block user creation
  RAISE WARNING 'handle_new_user failed: %', SQLERRM;
  RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Ensure RLS allows service role (bypass is automatic)
-- Add policy for agents to be listed by admin
DROP POLICY IF EXISTS "Admin view all profiles" ON public.profiles;
CREATE POLICY "Admin view all profiles" ON public.profiles
  FOR SELECT USING (public.get_user_role() = 'SUPER_ADMIN' OR auth.uid() = id);

DROP POLICY IF EXISTS "Admin manage profiles" ON public.profiles;
CREATE POLICY "Admin manage profiles" ON public.profiles
  FOR ALL USING (public.get_user_role() = 'SUPER_ADMIN');
