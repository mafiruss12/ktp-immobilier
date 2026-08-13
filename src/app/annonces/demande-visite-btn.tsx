"use client";

import { useRouter } from "next/navigation";

/**
 * Redirige vers le chat IA d'organisation de visite (n8n + fallback local).
 * Pas d'accès localisation / propriétaire côté visiteur.
 */
export function DemandeVisiteBtn({ bienId }: { bienId: string }) {
  const router = useRouter();

  return (
    <div className="mt-1">
      <button
        type="button"
        onClick={() => router.push(`/annonces/${bienId}/visite-ia`)}
        className="w-full text-center py-2.5 rounded-xl bg-orange-500 text-white text-sm font-semibold hover:bg-orange-600 transition shadow-sm"
      >
        Demander une visite
      </button>
      <p className="text-[11px] text-slate-400 text-center mt-1.5">
        Conversation avec l&apos;assistant KTP pour planifier la visite
      </p>
    </div>
  );
}
