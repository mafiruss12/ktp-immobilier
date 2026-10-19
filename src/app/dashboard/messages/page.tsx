import { cookies } from "next/headers";
import { FB_EMAIL_COOKIE, FB_UID_COOKIE } from "@/lib/firebase/session";
import { ChatPanel } from "@/components/dashboard/chat-panel";

export const dynamic = "force-dynamic";

export default async function MessagesPage({
  searchParams,
}: {
  searchParams?: Promise<{ peer?: string; bien_id?: string }> | { peer?: string; bien_id?: string };
}) {
  const jar = await cookies();
  const email = jar.get(FB_EMAIL_COOKIE)?.value || "";
  const uid = jar.get(FB_UID_COOKIE)?.value || "";

  const sp =
    searchParams && typeof (searchParams as Promise<unknown>).then === "function"
      ? await (searchParams as Promise<{ peer?: string; bien_id?: string }>)
      : (searchParams as { peer?: string; bien_id?: string } | undefined);

  const peer = sp?.peer || "";
  const bienId = sp?.bien_id || "";

  return (
    <div>
      <h1 className="text-2xl font-bold text-slate-900 mb-1">Messages</h1>
      <p className="text-slate-500 text-sm mb-6">
        {bienId
          ? "Conversation liée à une annonce — le destinataire voit le bien concerné."
          : "Salon général ou conversation privée. Depuis une fiche annonce, utilisez « Contacter » pour lier le message au bien."}
      </p>
      <ChatPanel
        meUid={uid}
        meEmail={email}
        initialPeerId={peer}
        initialBienId={bienId}
      />
    </div>
  );
}
