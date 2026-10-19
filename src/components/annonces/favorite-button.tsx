"use client";

import { useState } from "react";
import { Heart } from "lucide-react";
import { useRouter } from "next/navigation";

export function FavoriteButton({ bienId }: { bienId: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [ok, setOk] = useState(false);
  const [err, setErr] = useState("");

  async function toggle() {
    setBusy(true);
    setErr("");
    try {
      const res = await fetch("/api/favorites", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ bien_id: bienId }),
      });
      if (res.status === 401) {
        router.push(`/auth/login?redirect=/annonces/${bienId}`);
        return;
      }
      if (!res.ok) {
        const j = await res.json().catch(() => ({}));
        setErr(j.error || "Impossible d'ajouter");
        setBusy(false);
        return;
      }
      setOk(true);
    } catch {
      setErr("Erreur réseau");
    }
    setBusy(false);
  }

  return (
    <div className="inline-flex flex-col items-start gap-1">
      <button
        type="button"
        disabled={busy || ok}
        onClick={() => void toggle()}
        className="inline-flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 text-rose-800 px-4 py-2.5 text-sm font-semibold hover:bg-rose-100 disabled:opacity-70"
      >
        <Heart className={`w-4 h-4 ${ok ? "fill-rose-600" : ""}`} />
        {ok ? "Dans vos favoris" : busy ? "…" : "Ajouter aux favoris"}
      </button>
      {err ? <span className="text-xs text-red-600">{err}</span> : null}
    </div>
  );
}
