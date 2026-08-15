CREATE TABLE IF NOT EXISTS public.login_attempts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  identifier TEXT NOT NULL,
  ip_hash TEXT,
  success BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_login_attempts_id_created ON public.login_attempts(identifier, created_at DESC);

ALTER TABLE public.login_attempts ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "login_attempts_admin" ON public.login_attempts;
CREATE POLICY "login_attempts_admin" ON public.login_attempts FOR SELECT USING (
  EXISTS (SELECT 1 FROM profiles p WHERE p.id = auth.uid() AND p.role::text = 'SUPER_ADMIN')
);
-- inserts via service role / server only

INSERT INTO public.system_settings (key, value) VALUES
  ('SECURITY_MAX_LOGIN_ATTEMPTS', '5'),
  ('SECURITY_LOCKOUT_MINUTES', '15'),
  ('SECURITY_REQUIRE_EMAIL_VERIFIED', 'true')
ON CONFLICT (key) DO NOTHING;
