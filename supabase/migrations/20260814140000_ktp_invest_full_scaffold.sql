-- KTP Invest full scaffold (PRE_LAUNCH: no real fund collection)

CREATE TABLE IF NOT EXISTS public.investor_profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT,
  phone TEXT,
  country TEXT DEFAULT 'CI',
  kyc_status TEXT NOT NULL DEFAULT 'NOT_STARTED'
    CHECK (kyc_status IN ('NOT_STARTED','PENDING','VERIFIED','REJECTED','EXPIRED')),
  accepted_risks_at TIMESTAMPTZ,
  accepted_terms_at TIMESTAMPTZ,
  notes_admin TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.kyc_documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  doc_type TEXT NOT NULL CHECK (doc_type IN ('CNI','SELFIE','OTHER')),
  storage_path TEXT,
  url TEXT,
  status TEXT NOT NULL DEFAULT 'PENDING'
    CHECK (status IN ('PENDING','VERIFIED','REJECTED')),
  reviewed_by UUID REFERENCES auth.users(id),
  reviewed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- contributions = intention / souscription future (PRE_LAUNCH: only INTEREST or PENDING_MANUAL)
CREATE TABLE IF NOT EXISTS public.contributions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  projet_id UUID NOT NULL REFERENCES public.projets_invest(id) ON DELETE CASCADE,
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  montant NUMERIC(14,0) NOT NULL,
  status TEXT NOT NULL DEFAULT 'INTEREST'
    CHECK (status IN ('INTEREST','PENDING_MANUAL','CONFIRMED_OFFLINE','CANCELLED')),
  payment_provider TEXT,
  payment_ref TEXT,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.tranches_deblocage (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  projet_id UUID NOT NULL REFERENCES public.projets_invest(id) ON DELETE CASCADE,
  label TEXT NOT NULL,
  montant NUMERIC(14,0) NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'PLANNED'
    CHECK (status IN ('PLANNED','REQUESTED','PROOF_SUBMITTED','VALIDATED','PAID_OFFLINE','REJECTED')),
  preuve_url TEXT,
  preuve_notes TEXT,
  validated_by UUID REFERENCES auth.users(id),
  validated_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.missions_verification (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  projet_id UUID REFERENCES public.projets_invest(id) ON DELETE CASCADE,
  tranche_id UUID REFERENCES public.tranches_deblocage(id) ON DELETE SET NULL,
  assignee_id UUID REFERENCES auth.users(id),
  titre TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'ASSIGNED'
    CHECK (status IN ('ASSIGNED','IN_PROGRESS','SUBMITTED','VALIDATED','REJECTED')),
  rapport TEXT,
  photo_urls TEXT[],
  latitude NUMERIC,
  longitude NUMERIC,
  created_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.projets_invest ADD COLUMN IF NOT EXISTS confidence_score INT DEFAULT 0;
ALTER TABLE public.projets_invest ADD COLUMN IF NOT EXISTS return_type TEXT DEFAULT 'INDICATIF';
ALTER TABLE public.projets_invest ADD COLUMN IF NOT EXISTS return_note TEXT;

-- RLS
ALTER TABLE public.investor_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.kyc_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.contributions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tranches_deblocage ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.missions_verification ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "inv_prof_own" ON public.investor_profiles;
CREATE POLICY "inv_prof_own" ON public.investor_profiles FOR SELECT USING (auth.uid() = user_id
  OR EXISTS (SELECT 1 FROM profiles p WHERE p.id = auth.uid() AND p.role::text = 'SUPER_ADMIN'));
DROP POLICY IF EXISTS "inv_prof_upsert_own" ON public.investor_profiles;
CREATE POLICY "inv_prof_upsert_own" ON public.investor_profiles FOR INSERT WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "inv_prof_update_own" ON public.investor_profiles;
CREATE POLICY "inv_prof_update_own" ON public.investor_profiles FOR UPDATE USING (
  auth.uid() = user_id OR EXISTS (SELECT 1 FROM profiles p WHERE p.id = auth.uid() AND p.role::text = 'SUPER_ADMIN')
);

DROP POLICY IF EXISTS "kyc_own" ON public.kyc_documents;
CREATE POLICY "kyc_own" ON public.kyc_documents FOR SELECT USING (auth.uid() = user_id
  OR EXISTS (SELECT 1 FROM profiles p WHERE p.id = auth.uid() AND p.role::text = 'SUPER_ADMIN'));
DROP POLICY IF EXISTS "kyc_insert_own" ON public.kyc_documents;
CREATE POLICY "kyc_insert_own" ON public.kyc_documents FOR INSERT WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "kyc_admin_upd" ON public.kyc_documents;
CREATE POLICY "kyc_admin_upd" ON public.kyc_documents FOR UPDATE USING (
  EXISTS (SELECT 1 FROM profiles p WHERE p.id = auth.uid() AND p.role::text = 'SUPER_ADMIN')
);

DROP POLICY IF EXISTS "contrib_own" ON public.contributions;
CREATE POLICY "contrib_own" ON public.contributions FOR SELECT USING (auth.uid() = user_id
  OR EXISTS (SELECT 1 FROM profiles p WHERE p.id = auth.uid() AND p.role::text = 'SUPER_ADMIN'));
DROP POLICY IF EXISTS "contrib_insert_own" ON public.contributions;
CREATE POLICY "contrib_insert_own" ON public.contributions FOR INSERT WITH CHECK (
  auth.uid() = user_id AND status IN ('INTEREST','PENDING_MANUAL')
);
DROP POLICY IF EXISTS "contrib_admin" ON public.contributions;
CREATE POLICY "contrib_admin" ON public.contributions FOR ALL USING (
  EXISTS (SELECT 1 FROM profiles p WHERE p.id = auth.uid() AND p.role::text = 'SUPER_ADMIN')
);

DROP POLICY IF EXISTS "tranches_public_read" ON public.tranches_deblocage;
CREATE POLICY "tranches_public_read" ON public.tranches_deblocage FOR SELECT USING (
  EXISTS (SELECT 1 FROM projets_invest pr WHERE pr.id = tranches_deblocage.projet_id
    AND pr.status IN ('OUVERT','COMPLET','EN_COURS','CLOTURE'))
  OR EXISTS (SELECT 1 FROM profiles p WHERE p.id = auth.uid() AND p.role::text = 'SUPER_ADMIN')
);
DROP POLICY IF EXISTS "tranches_admin" ON public.tranches_deblocage;
CREATE POLICY "tranches_admin" ON public.tranches_deblocage FOR ALL USING (
  EXISTS (SELECT 1 FROM profiles p WHERE p.id = auth.uid() AND p.role::text = 'SUPER_ADMIN')
);

DROP POLICY IF EXISTS "missions_assignee" ON public.missions_verification;
CREATE POLICY "missions_assignee" ON public.missions_verification FOR SELECT USING (
  auth.uid() = assignee_id OR EXISTS (SELECT 1 FROM profiles p WHERE p.id = auth.uid() AND p.role::text = 'SUPER_ADMIN')
);
DROP POLICY IF EXISTS "missions_admin" ON public.missions_verification;
CREATE POLICY "missions_admin" ON public.missions_verification FOR ALL USING (
  EXISTS (SELECT 1 FROM profiles p WHERE p.id = auth.uid() AND p.role::text = 'SUPER_ADMIN')
);
DROP POLICY IF EXISTS "missions_update_assignee" ON public.missions_verification;
CREATE POLICY "missions_update_assignee" ON public.missions_verification FOR UPDATE USING (
  auth.uid() = assignee_id OR EXISTS (SELECT 1 FROM profiles p WHERE p.id = auth.uid() AND p.role::text = 'SUPER_ADMIN')
);
