"use client";

import { useRouter } from "next/navigation";

/**
 * Redirige vers le chat IA d'organisation de visite.
 */
export function DemandeVisiteBtn({ bienId }: { bienId: string }) {
  const router = useRouter();

  return (
    <div>
      <button
        type="button"
        onClick={() => router.push(`/annonces/${bienId}/visite-ia`)}
        className="w-full text-center py-3.5 rounded-2xl bg-gradient-to-r from-orange-500 to-amber-500 text-white text-sm font-semibold hover:from-orange-600 hover:to-amber-600 transition shadow-lg shadow-orange-500/25"
      >
        Demander une visite
      </button>
      <p className="text-[11px] text-slate-400 text-center mt-2">
        Assistante KTP autonome · créneau + WhatsApp
      </p>
    </div>
  );
}
