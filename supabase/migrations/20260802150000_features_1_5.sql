-- Favoris clients
CREATE TABLE IF NOT EXISTS public.favoris (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  bien_id UUID REFERENCES public.biens(id) ON DELETE CASCADE NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(client_id, bien_id)
);

ALTER TABLE public.favoris ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Clients manage own favoris" ON public.favoris;
CREATE POLICY "Clients manage own favoris" ON public.favoris
  FOR ALL USING (client_id = auth.uid() OR public.get_user_role() = 'SUPER_ADMIN');

-- Storage bucket for property photos (via SQL if possible)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'biens-photos',
  'biens-photos',
  true,
  5242880,
  ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/jpg']
)
ON CONFLICT (id) DO NOTHING;

-- Storage policies
DROP POLICY IF EXISTS "Public read biens photos" ON storage.objects;
CREATE POLICY "Public read biens photos" ON storage.objects
  FOR SELECT USING (bucket_id = 'biens-photos');

DROP POLICY IF EXISTS "Auth upload biens photos" ON storage.objects;
CREATE POLICY "Auth upload biens photos" ON storage.objects
  FOR INSERT WITH CHECK (
    bucket_id = 'biens-photos'
    AND auth.role() = 'authenticated'
  );

DROP POLICY IF EXISTS "Auth update own biens photos" ON storage.objects;
CREATE POLICY "Auth update own biens photos" ON storage.objects
  FOR UPDATE USING (bucket_id = 'biens-photos' AND auth.role() = 'authenticated');

DROP POLICY IF EXISTS "Auth delete own biens photos" ON storage.objects;
CREATE POLICY "Auth delete own biens photos" ON storage.objects
  FOR DELETE USING (bucket_id = 'biens-photos' AND auth.role() = 'authenticated');

-- Index for filters
CREATE INDEX IF NOT EXISTS idx_biens_type_tx ON public.biens(type, transaction);
CREATE INDEX IF NOT EXISTS idx_biens_prix ON public.biens(prix);
CREATE INDEX IF NOT EXISTS idx_favoris_client ON public.favoris(client_id);
