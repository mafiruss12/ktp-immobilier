CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
DECLARE
  user_role_val user_role;
BEGIN
  BEGIN
    user_role_val := COALESCE((NEW.raw_user_meta_data->>'role')::user_role, 'CLIENT'::user_role);
  EXCEPTION WHEN OTHERS THEN
    user_role_val := 'CLIENT'::user_role;
  END;

  INSERT INTO public.profiles (id, email, full_name, role, agent_code)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', split_part(NEW.email, '@', 1)),
    user_role_val,
    NEW.raw_user_meta_data->>'agent_code'
  )
  ON CONFLICT (id) DO UPDATE SET
    email = EXCLUDED.email,
    full_name = COALESCE(EXCLUDED.full_name, public.profiles.full_name),
    role = EXCLUDED.role,
    agent_code = COALESCE(EXCLUDED.agent_code, public.profiles.agent_code);

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
