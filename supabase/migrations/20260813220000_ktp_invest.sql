-- KTP Invest (same platform)
CREATE TABLE IF NOT EXISTS public.projets_invest (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  titre TEXT NOT NULL,
  description TEXT,
  bien_id UUID REFERENCES public.biens(id) ON DELETE SET NULL,
  montant_cible NUMERIC(14,0) NOT NULL DEFAULT 0,
  montant_min_part NUMERIC(14,0) NOT NULL DEFAULT 0,
  montant_engage NUMERIC(14,0) NOT NULL DEFAULT 0,
  duree_mois INT,
  usage_fonds TEXT,
  risques_texte TEXT,
  disclaimer TEXT DEFAULT 'Investir comporte des risques de perte partielle ou totale du capital. Aucun rendement n''est garanti. KTP Invest n''est pas un établissement financier.',
  status TEXT NOT NULL DEFAULT 'BROUILLON'
    CHECK (status IN ('BROUILLON','EN_REVUE','OUVERT','COMPLET','EN_COURS','CLOTURE','ANNULE')),
  cover_url TEXT,
  published_at TIMESTAMPTZ,
  created_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.interets_invest (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  projet_id UUID NOT NULL REFERENCES public.projets_invest(id) ON DELETE CASCADE,
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  nom TEXT,
  email TEXT,
  telephone TEXT,
  montant_souhaite NUMERIC(14,0),
  status TEXT NOT NULL DEFAULT 'INTERET'
    CHECK (status IN ('INTERET','CONTACTE','CONFIRME','REFUSE','ANNULE')),
  notes_ktp TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.rapports_projet (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  projet_id UUID NOT NULL REFERENCES public.projets_invest(id) ON DELETE CASCADE,
  titre TEXT NOT NULL,
  corps TEXT,
  photo_url TEXT,
  created_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_projets_invest_status ON public.projets_invest(status);
CREATE INDEX IF NOT EXISTS idx_interets_projet ON public.interets_invest(projet_id);

ALTER TABLE public.projets_invest ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.interets_invest ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rapports_projet ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "projets_public_read" ON public.projets_invest;
CREATE POLICY "projets_public_read" ON public.projets_invest
  FOR SELECT USING (status IN ('OUVERT','COMPLET','EN_COURS','CLOTURE'));

DROP POLICY IF EXISTS "projets_admin_all" ON public.projets_invest;
CREATE POLICY "projets_admin_all" ON public.projets_invest
  FOR ALL USING (
    EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = auth.uid() AND p.role::text = 'SUPER_ADMIN')
  )
  WITH CHECK (
    EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = auth.uid() AND p.role::text = 'SUPER_ADMIN')
  );

DROP POLICY IF EXISTS "interets_insert_public" ON public.interets_invest;
CREATE POLICY "interets_insert_public" ON public.interets_invest
  FOR INSERT WITH CHECK (true);

DROP POLICY IF EXISTS "interets_admin_read" ON public.interets_invest;
CREATE POLICY "interets_admin_read" ON public.interets_invest
  FOR SELECT USING (
    auth.uid() = user_id
    OR EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = auth.uid() AND p.role::text = 'SUPER_ADMIN')
  );

DROP POLICY IF EXISTS "interets_admin_update" ON public.interets_invest;
CREATE POLICY "interets_admin_update" ON public.interets_invest
  FOR UPDATE USING (
    EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = auth.uid() AND p.role::text = 'SUPER_ADMIN')
  );

DROP POLICY IF EXISTS "rapports_public_read" ON public.rapports_projet;
CREATE POLICY "rapports_public_read" ON public.rapports_projet
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.projets_invest pr
      WHERE pr.id = rapports_projet.projet_id
        AND pr.status IN ('OUVERT','COMPLET','EN_COURS','CLOTURE')
    )
  );

DROP POLICY IF EXISTS "rapports_admin_all" ON public.rapports_projet;
CREATE POLICY "rapports_admin_all" ON public.rapports_projet
  FOR ALL USING (
    EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = auth.uid() AND p.role::text = 'SUPER_ADMIN')
  )
  WITH CHECK (
    EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = auth.uid() AND p.role::text = 'SUPER_ADMIN')
  );
