"use client";

import { useRouter } from "next/navigation";
import { MessageSquare } from "lucide-react";

/**
 * Ouvre le chat dashboard avec le contexte de l'annonce
 * (propriétaire / agent si connu).
 */
export function ContactAnnonceButton({
  bienId,
  ownerId,
  agentId,
  titre,
}: {
  bienId: string;
  ownerId?: string | null;
  agentId?: string | null;
  titre?: string;
}) {
  const router = useRouter();

  function go() {
    const peer = ownerId || agentId || "";
    const q = new URLSearchParams();
    if (peer) q.set("peer", peer);
    q.set("bien_id", bienId);
    if (titre) q.set("titre", titre);
    router.push(`/dashboard/messages?${q.toString()}`);
  }

  return (
    <button
      type="button"
      onClick={go}
      className="flex items-center justify-center gap-2 w-full rounded-2xl border-2 border-blue-200 bg-blue-50 text-blue-800 font-semibold py-3.5 hover:bg-blue-100 transition text-sm"
    >
      <MessageSquare className="w-4 h-4" />
      Contacter (chat lié à l&apos;annonce)
    </button>
  );
}
