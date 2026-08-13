-- Videos for property listings
CREATE TABLE IF NOT EXISTS public.videos_biens (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  bien_id UUID REFERENCES public.biens(id) ON DELETE CASCADE NOT NULL,
  url TEXT NOT NULL,
  storage_path TEXT,
  titre TEXT,
  ordre INT DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.videos_biens ENABLE ROW LEVEL SECURITY;

-- Public can read videos of published properties only
DROP POLICY IF EXISTS "videos_public_read_published" ON public.videos_biens;
CREATE POLICY "videos_public_read_published" ON public.videos_biens
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.biens b
      WHERE b.id = videos_biens.bien_id AND b.status = 'PUBLIE'
    )
  );

DROP POLICY IF EXISTS "videos_agent_manage" ON public.videos_biens;
CREATE POLICY "videos_agent_manage" ON public.videos_biens
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.biens b
      WHERE b.id = videos_biens.bien_id
        AND (b.agent_id = auth.uid() OR EXISTS (
          SELECT 1 FROM public.profiles p WHERE p.id = auth.uid() AND p.role IN ('SUPER_ADMIN','ADMIN')
        ))
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.biens b
      WHERE b.id = videos_biens.bien_id
        AND (b.agent_id = auth.uid() OR EXISTS (
          SELECT 1 FROM public.profiles p WHERE p.id = auth.uid() AND p.role IN ('SUPER_ADMIN','ADMIN')
        ))
    )
  );

-- Visit AI conversation log (optional audit)
CREATE TABLE IF NOT EXISTS public.visite_ia_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  bien_id UUID REFERENCES public.biens(id) ON DELETE CASCADE,
  session_id TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('user','assistant','system')),
  content TEXT NOT NULL,
  meta JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.visite_ia_messages ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "visite_ia_insert_any" ON public.visite_ia_messages;
CREATE POLICY "visite_ia_insert_any" ON public.visite_ia_messages
  FOR INSERT WITH CHECK (true);

DROP POLICY IF EXISTS "visite_ia_select_own_session" ON public.visite_ia_messages;
CREATE POLICY "visite_ia_select_own_session" ON public.visite_ia_messages
  FOR SELECT USING (true);
