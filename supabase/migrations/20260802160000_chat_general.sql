-- Allow general chats (not only linked to visite/bien)
ALTER TABLE public.conversations DROP CONSTRAINT IF EXISTS conversation_link;

-- Broader conversation policies
DROP POLICY IF EXISTS "Participants can view conversations" ON public.conversations;
CREATE POLICY "Participants can view conversations" ON public.conversations
  FOR SELECT USING (
    client_id = auth.uid()
    OR agent_id = auth.uid()
    OR public.get_user_role() = 'SUPER_ADMIN'
  );

DROP POLICY IF EXISTS "Users can create conversations" ON public.conversations;
CREATE POLICY "Users can create conversations" ON public.conversations
  FOR INSERT WITH CHECK (
    client_id = auth.uid()
    OR agent_id = auth.uid()
    OR public.get_user_role() = 'SUPER_ADMIN'
  );

DROP POLICY IF EXISTS "Participants update conversations" ON public.conversations;
CREATE POLICY "Participants update conversations" ON public.conversations
  FOR UPDATE USING (
    client_id = auth.uid()
    OR agent_id = auth.uid()
    OR public.get_user_role() = 'SUPER_ADMIN'
  );

-- Messages: allow update for read status
DROP POLICY IF EXISTS "Participants update messages" ON public.messages;
CREATE POLICY "Participants update messages" ON public.messages
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM public.conversations c
      WHERE c.id = conversation_id
      AND (c.client_id = auth.uid() OR c.agent_id = auth.uid() OR public.get_user_role() = 'SUPER_ADMIN')
    )
  );

-- Enable realtime for messages (if not already)
DO $$
BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.messages;
EXCEPTION WHEN duplicate_object THEN
  NULL;
END $$;

DO $$
BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.conversations;
EXCEPTION WHEN duplicate_object THEN
  NULL;
END $$;
