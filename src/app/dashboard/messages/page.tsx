import { cookies } from "next/headers";
import { listCollection } from "@/lib/firebase/db";
import { FB_EMAIL_COOKIE } from "@/lib/firebase/session";
import { ChatPanel } from "@/components/dashboard/chat-panel";

export const dynamic = "force-dynamic";

export default async function MessagesPage() {
  const messages = await listCollection("messages", 100);
  const email = (await cookies()).get(FB_EMAIL_COOKIE)?.value || "";
  return (
    <div>
      <h1 className="text-2xl font-bold text-slate-900 mb-1">Chat</h1>
      <p className="text-slate-500 text-sm mb-6">Échange interne (Firebase)</p>
      <ChatPanel
        me={email}
        initial={messages.map((m) => ({
          id: String(m.id),
          content: m.content as string | undefined,
          body: m.body as string | undefined,
          message: m.message as string | undefined,
          sender_email: m.sender_email as string | undefined,
          created_at: m.created_at as string | undefined,
        }))}
      />
    </div>
  );
}
