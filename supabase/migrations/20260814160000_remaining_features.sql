-- Invitations cercle restreint
CREATE TABLE IF NOT EXISTS public.project_invitations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  projet_id UUID NOT NULL REFERENCES public.projets_invest(id) ON DELETE CASCADE,
  token TEXT NOT NULL UNIQUE,
  email TEXT,
  max_uses INT DEFAULT 1,
  uses INT DEFAULT 0,
  expires_at TIMESTAMPTZ,
  created_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.project_invitations ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "inv_admin" ON public.project_invitations;
CREATE POLICY "inv_admin" ON public.project_invitations FOR ALL USING (
  EXISTS (SELECT 1 FROM profiles p WHERE p.id = auth.uid() AND p.role::text = 'SUPER_ADMIN')
);
DROP POLICY IF EXISTS "inv_public_read_token" ON public.project_invitations;
CREATE POLICY "inv_public_read_token" ON public.project_invitations FOR SELECT USING (true);

-- Soft role flags on profiles (sans casser enum user_role)
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS is_investisseur BOOLEAN DEFAULT false;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS is_porteur BOOLEAN DEFAULT false;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS is_verificateur BOOLEAN DEFAULT false;

-- Confidence + return already may exist; ensure
ALTER TABLE public.projets_invest ADD COLUMN IF NOT EXISTS confidence_score INT DEFAULT 0;
ALTER TABLE public.projets_invest ADD COLUMN IF NOT EXISTS return_type TEXT DEFAULT 'INDICATIF';
ALTER TABLE public.projets_invest ADD COLUMN IF NOT EXISTS return_note TEXT;
ALTER TABLE public.projets_invest ADD COLUMN IF NOT EXISTS invite_only BOOLEAN DEFAULT false;
