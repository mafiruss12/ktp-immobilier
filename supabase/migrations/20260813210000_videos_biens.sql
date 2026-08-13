CREATE TABLE IF NOT EXISTS public.videos_biens (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  bien_id UUID REFERENCES public.biens(id) ON DELETE CASCADE NOT NULL,
  url TEXT NOT NULL,
  storage_path TEXT,
  titre TEXT,
  ordre INT DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_videos_biens_bien ON public.videos_biens(bien_id);
ALTER TABLE public.videos_biens ENABLE ROW LEVEL SECURITY;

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
      WHERE b.id = videos_biens.bien_id AND b.agent_id = auth.uid()
    )
    OR EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = auth.uid() AND p.role::text IN ('SUPER_ADMIN', 'AGENT')
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.biens b
      WHERE b.id = videos_biens.bien_id AND b.agent_id = auth.uid()
    )
    OR EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = auth.uid() AND p.role::text IN ('SUPER_ADMIN', 'AGENT')
    )
  );

SELECT 'videos_ok' AS s;
