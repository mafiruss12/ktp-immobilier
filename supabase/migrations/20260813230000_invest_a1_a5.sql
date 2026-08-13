-- A1: system settings + regulatory mode
CREATE TABLE IF NOT EXISTS public.system_settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  updated_by UUID REFERENCES auth.users(id)
);

INSERT INTO public.system_settings (key, value)
VALUES ('REGULATORY_MODE', 'PRE_LAUNCH')
ON CONFLICT (key) DO NOTHING;

INSERT INTO public.system_settings (key, value)
VALUES ('INVEST_PAYMENTS_ENABLED', 'false')
ON CONFLICT (key) DO NOTHING;

ALTER TABLE public.system_settings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "settings_public_read_mode" ON public.system_settings;
CREATE POLICY "settings_public_read_mode" ON public.system_settings
  FOR SELECT USING (key IN ('REGULATORY_MODE', 'INVEST_PAYMENTS_ENABLED'));

DROP POLICY IF EXISTS "settings_admin_all" ON public.system_settings;
CREATE POLICY "settings_admin_all" ON public.system_settings
  FOR ALL USING (
    EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = auth.uid() AND p.role::text = 'SUPER_ADMIN')
  )
  WITH CHECK (
    EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = auth.uid() AND p.role::text = 'SUPER_ADMIN')
  );

-- A1: formal audit_logs
CREATE TABLE IF NOT EXISTS public.audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id UUID REFERENCES auth.users(id),
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id TEXT,
  old_value JSONB,
  new_value JSONB,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_audit_logs_created ON public.audit_logs(created_at DESC);

ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "audit_admin_read" ON public.audit_logs;
CREATE POLICY "audit_admin_read" ON public.audit_logs
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = auth.uid() AND p.role::text = 'SUPER_ADMIN')
  );

DROP POLICY IF EXISTS "audit_insert_auth" ON public.audit_logs;
CREATE POLICY "audit_insert_auth" ON public.audit_logs
  FOR INSERT WITH CHECK (auth.uid() IS NOT NULL);

-- A2: enrich projets_invest
ALTER TABLE public.projets_invest ADD COLUMN IF NOT EXISTS slug TEXT;
ALTER TABLE public.projets_invest ADD COLUMN IF NOT EXISTS localisation_zone TEXT;
ALTER TABLE public.projets_invest ADD COLUMN IF NOT EXISTS promoteur_nom TEXT;
ALTER TABLE public.projets_invest ADD COLUMN IF NOT EXISTS risks_complete BOOLEAN DEFAULT false;

CREATE UNIQUE INDEX IF NOT EXISTS idx_projets_invest_slug ON public.projets_invest(slug) WHERE slug IS NOT NULL;

-- A2: structured risks (mandatory for publish)
CREATE TABLE IF NOT EXISTS public.project_risks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  projet_id UUID NOT NULL REFERENCES public.projets_invest(id) ON DELETE CASCADE,
  category TEXT NOT NULL,
  description TEXT NOT NULL,
  severity TEXT DEFAULT 'MOYEN' CHECK (severity IN ('FAIBLE','MOYEN','ELEVE','CRITIQUE')),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(projet_id, category)
);

ALTER TABLE public.project_risks ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "risks_public_read" ON public.project_risks;
CREATE POLICY "risks_public_read" ON public.project_risks
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.projets_invest pr
      WHERE pr.id = project_risks.projet_id
        AND pr.status IN ('OUVERT','COMPLET','EN_COURS','CLOTURE')
    )
  );

DROP POLICY IF EXISTS "risks_admin_all" ON public.project_risks;
CREATE POLICY "risks_admin_all" ON public.project_risks
  FOR ALL USING (
    EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = auth.uid() AND p.role::text = 'SUPER_ADMIN')
  )
  WITH CHECK (
    EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = auth.uid() AND p.role::text = 'SUPER_ADMIN')
  );

-- A3: project documents metadata
CREATE TABLE IF NOT EXISTS public.project_documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  projet_id UUID NOT NULL REFERENCES public.projets_invest(id) ON DELETE CASCADE,
  nom TEXT NOT NULL,
  doc_type TEXT DEFAULT 'AUTRE',
  storage_path TEXT,
  url TEXT,
  visibility TEXT NOT NULL DEFAULT 'PUBLIC' CHECK (visibility IN ('PUBLIC','PRIVATE')),
  version TEXT DEFAULT '1',
  created_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.project_documents ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "docs_public_read" ON public.project_documents;
CREATE POLICY "docs_public_read" ON public.project_documents
  FOR SELECT USING (
    visibility = 'PUBLIC'
    AND EXISTS (
      SELECT 1 FROM public.projets_invest pr
      WHERE pr.id = project_documents.projet_id
        AND pr.status IN ('OUVERT','COMPLET','EN_COURS','CLOTURE')
    )
  );

DROP POLICY IF EXISTS "docs_admin_all" ON public.project_documents;
CREATE POLICY "docs_admin_all" ON public.project_documents
  FOR ALL USING (
    EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = auth.uid() AND p.role::text = 'SUPER_ADMIN')
  )
  WITH CHECK (
    EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = auth.uid() AND p.role::text = 'SUPER_ADMIN')
  );

-- Required risk categories constant via comment
COMMENT ON TABLE public.project_risks IS 'Categories min for OUVERT: FONCIER,JURIDIQUE,CONSTRUCTION,RETARD,MARCHE,COMMERCIALISATION,FINANCIER,LIQUIDITE,PERTE_CAPITAL,REGLEMENTAIRE';
