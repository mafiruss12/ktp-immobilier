DROP POLICY IF EXISTS "Users insert journal" ON public.journal_activites;
CREATE POLICY "Users insert journal" ON public.journal_activites
  FOR INSERT WITH CHECK (auth.uid() = user_id OR public.get_user_role() = 'SUPER_ADMIN');

DROP POLICY IF EXISTS "Admin view journal" ON public.journal_activites;
CREATE POLICY "Admin view journal" ON public.journal_activites
  FOR SELECT USING (public.get_user_role() = 'SUPER_ADMIN' OR user_id = auth.uid());

DROP POLICY IF EXISTS "Agents manage rapports" ON public.rapports_visites;
CREATE POLICY "Agents manage rapports" ON public.rapports_visites
  FOR ALL USING (
    public.get_user_role() = 'SUPER_ADMIN'
    OR created_by = auth.uid()
    OR EXISTS (
      SELECT 1 FROM public.visites v
      WHERE v.id = visite_id AND v.agent_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "Agents notify" ON public.notifications;
CREATE POLICY "Agents notify" ON public.notifications
  FOR INSERT WITH CHECK (public.get_user_role() IN ('SUPER_ADMIN', 'AGENT'));
