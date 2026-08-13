-- A1: system settings + regulatory mode
CREATE TABLE IF NOT EXISTS public.system_settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  updated_by UUID REFERENCES auth.users(id)
);

ALTER TABLE public.system_settings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "settings_public_read_regulatory" ON public.system_settings;
CREATE POLICY "settings_public_read_regulatory" ON public.system_settings
  FOR SELECT USING (key = 'REGULATORY_MODE');

DROP POLICY IF EXISTS "settings_admin_all" ON public.system_settings;
CREATE POLICY "settings_admin_all" ON public.system_settings
  FOR ALL USING (
    EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = auth.uid() AND p.role::text = 'SUPER_ADMIN')
  )
  WITH CHECK (
    EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = auth.uid() AND p.role::text = 'SUPER_ADMIN')
  );

INSERT INTO public.system_settings (key, value)
VALUES ('REGULATORY_MODE', 'PRE_LAUNCH')
ON CONFLICT (key) DO NOTHING;

INSERT INTO public.system_settings (key, value)
VALUES ('INVEST_PAYMENTS_ENABLED', 'false')
ON CONFLICT (key) DO NOTHING;

-- A2: enrich projets_invest
ALTER TABLE public.projets_invest
  ADD COLUMN IF NOT EXISTS slug TEXT,
  ADD COLUMN IF NOT EXISTS localisation_zone TEXT,
  ADD COLUMN IF NOT EXISTS promoteur TEXT,
  ADD COLUMN IF NOT EXISTS risks_complete BOOLEAN NOT NULL DEFAULT false;

CREATE UNIQUE INDEX IF NOT EXISTS projets_invest_slug_uidx
  ON public.projets_invest (slug)
  WHERE slug IS NOT NULL;

-- Structured risks (required before OUVERT)
CREATE TABLE IF NOT EXISTS public.project_risks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  projet_id UUID NOT NULL REFERENCES public.projets_invest(id) ON DELETE CASCADE,
  category TEXT NOT NULL CHECK (category IN (
    'FONCIER','JURIDIQUE','CONSTRUCTION','RETARD','MARCHE',
    'COMMERCIALISATION','FINANCIER','LIQUIDITE','PERTE_CAPITAL','REGLEMENTAIRE'
  )),
  description TEXT NOT NULL,
  severity TEXT DEFAULT 'MOYEN' CHECK (severity IN ('FAIBLE','MOYEN','ELEVE')),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE (projet_id, category)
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

-- audit_logs formal (complement journal_activites)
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

ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "audit_admin_read" ON public.audit_logs;
CREATE POLICY "audit_admin_read" ON public.audit_logs
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = auth.uid() AND p.role::text = 'SUPER_ADMIN')
  );

DROP POLICY IF EXISTS "audit_admin_insert" ON public.audit_logs;
CREATE POLICY "audit_admin_insert" ON public.audit_logs
  FOR INSERT WITH CHECK (
    EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = auth.uid() AND p.role::text = 'SUPER_ADMIN')
  );

-- No delete policy for clients (admin only via service role if needed)
