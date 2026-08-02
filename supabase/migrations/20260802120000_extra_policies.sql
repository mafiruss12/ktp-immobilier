-- Allow SUPER_ADMIN full access on biens
CREATE POLICY "Admin full access biens" ON public.biens
  FOR ALL USING (public.get_user_role() = 'SUPER_ADMIN');

-- Photos: related users
CREATE POLICY "View photos of visible biens" ON public.photos_biens
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.biens b
      WHERE b.id = bien_id
      AND (b.status = 'PUBLIE' OR b.agent_id = auth.uid() OR public.get_user_role() = 'SUPER_ADMIN')
    )
  );

CREATE POLICY "Agents insert photos" ON public.photos_biens
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.biens b
      WHERE b.id = bien_id AND (b.agent_id = auth.uid() OR public.get_user_role() = 'SUPER_ADMIN')
    )
  );

-- Agents update their proprietaires
CREATE POLICY "Agents update proprietaires" ON public.proprietaires
  FOR UPDATE USING (
    public.get_user_role() = 'SUPER_ADMIN' OR assigned_agent_id = auth.uid() OR created_by = auth.uid()
  );

-- Admin can insert any
CREATE POLICY "Admin insert proprietaires" ON public.proprietaires
  FOR ALL USING (public.get_user_role() = 'SUPER_ADMIN');

-- Visites update
CREATE POLICY "Admin and agent update visits" ON public.visites
  FOR UPDATE USING (
    public.get_user_role() = 'SUPER_ADMIN' OR agent_id = auth.uid()
  );

-- Conversations insert
CREATE POLICY "Admin create conversations" ON public.conversations
  FOR INSERT WITH CHECK (public.get_user_role() = 'SUPER_ADMIN' OR public.get_user_role() = 'AGENT');

-- Profiles: admin can view all
CREATE POLICY "Admin view all profiles" ON public.profiles
  FOR SELECT USING (public.get_user_role() = 'SUPER_ADMIN' OR auth.uid() = id);

CREATE POLICY "Admin update all profiles" ON public.profiles
  FOR UPDATE USING (public.get_user_role() = 'SUPER_ADMIN' OR auth.uid() = id);

CREATE POLICY "Admin insert profiles" ON public.profiles
  FOR INSERT WITH CHECK (public.get_user_role() = 'SUPER_ADMIN');
