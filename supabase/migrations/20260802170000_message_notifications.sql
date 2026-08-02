CREATE OR REPLACE FUNCTION public.notify_on_new_message()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  conv RECORD;
  recipient UUID;
  sender_name TEXT;
  preview TEXT;
BEGIN
  SELECT * INTO conv FROM public.conversations WHERE id = NEW.conversation_id;
  IF conv IS NULL THEN
    RETURN NEW;
  END IF;

  -- Recipient = the other participant
  IF NEW.sender_id = conv.client_id THEN
    recipient := conv.agent_id;
  ELSIF NEW.sender_id = conv.agent_id THEN
    recipient := conv.client_id;
  ELSE
    -- sender is admin or other: notify both sides except sender
    recipient := COALESCE(
      CASE WHEN conv.client_id IS DISTINCT FROM NEW.sender_id THEN conv.client_id END,
      conv.agent_id
    );
  END IF;

  IF recipient IS NULL OR recipient = NEW.sender_id THEN
    RETURN NEW;
  END IF;

  SELECT COALESCE(full_name, email, 'Utilisateur') INTO sender_name
  FROM public.profiles WHERE id = NEW.sender_id;

  preview := LEFT(NEW.content, 120);

  INSERT INTO public.notifications (user_id, title, body, type, link)
  VALUES (
    recipient,
    'Nouveau message de ' || sender_name,
    preview,
    'message',
    '/dashboard/messages'
  );

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_new_message_notify ON public.messages;
CREATE TRIGGER on_new_message_notify
  AFTER INSERT ON public.messages
  FOR EACH ROW EXECUTE FUNCTION public.notify_on_new_message();
