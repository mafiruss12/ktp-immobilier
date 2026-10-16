import { cookies } from "next/headers";
import { FB_EMAIL_COOKIE, FB_UID_COOKIE } from "@/lib/firebase/session";
import { ChatPanel } from "@/components/dashboard/chat-panel";

export const dynamic = "force-dynamic";

export default async function MessagesPage() {
  const jar = await cookies();
  const email = jar.get(FB_EMAIL_COOKIE)?.value || "";
  const uid = jar.get(FB_UID_COOKIE)?.value || "";
  return (
    <div>
      <h1 className="text-2xl font-bold text-slate-900 mb-1">Messages</h1>
      <p className="text-slate-500 text-sm mb-6">
        Salon général et conversations privées entre utilisateurs de la plateforme.
      </p>
      <ChatPanel meUid={uid} meEmail={email} />
    </div>
  );
}
