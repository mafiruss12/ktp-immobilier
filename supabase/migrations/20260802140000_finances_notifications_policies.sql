-- Transactions & commissions policies
DROP POLICY IF EXISTS "Admin manage transactions" ON public.transactions;
CREATE POLICY "Admin manage transactions" ON public.transactions
  FOR ALL USING (public.get_user_role() = 'SUPER_ADMIN');

DROP POLICY IF EXISTS "Admin manage commissions" ON public.commissions;
CREATE POLICY "Admin manage commissions" ON public.commissions
  FOR ALL USING (public.get_user_role() = 'SUPER_ADMIN');

DROP POLICY IF EXISTS "Agents view own commissions" ON public.commissions;
CREATE POLICY "Agents view own commissions" ON public.commissions
  FOR SELECT USING (agent_id = auth.uid() OR public.get_user_role() = 'SUPER_ADMIN');

-- Notifications insert via authenticated (for admin actions) 
DROP POLICY IF EXISTS "Users insert notifications" ON public.notifications;
-- Only service role / admin should insert - handled by admin client

DROP POLICY IF EXISTS "Admin insert notifications" ON public.notifications;
CREATE POLICY "Admin insert notifications" ON public.notifications
  FOR INSERT WITH CHECK (public.get_user_role() = 'SUPER_ADMIN');

-- Generations IA
DROP POLICY IF EXISTS "Users manage ia generations" ON public.generations_ia;
CREATE POLICY "Users manage ia generations" ON public.generations_ia
  FOR ALL USING (
    created_by = auth.uid() OR public.get_user_role() = 'SUPER_ADMIN'
  );

-- Allow agents and admin to select all agent profiles for assignment
DROP POLICY IF EXISTS "View agents for assignment" ON public.profiles;
CREATE POLICY "View agents for assignment" ON public.profiles
  FOR SELECT USING (
    auth.uid() = id
    OR public.get_user_role() = 'SUPER_ADMIN'
    OR (role = 'AGENT' AND public.get_user_role() IN ('SUPER_ADMIN', 'AGENT'))
  );
