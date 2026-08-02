"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { formatPrice } from "@/lib/utils";

type Bien = {
  id: string;
  titre: string;
  prix: number;
  type: string;
  transaction: string;
  adresse: string;
  status: string;
  description: string | null;
  profiles?: { full_name: string; agent_code: string } | null;
};

export default function AnnoncesValidationPage() {
  const [biens, setBiens] = useState<Bien[]>([]);
  const [loading, setLoading] = useState<string | null>(null);

  async function load() {
    const supabase = createClient();
    const { data } = await supabase
      .from("biens")
      .select("*, profiles!biens_agent_id_fkey(full_name, agent_code)")
      .in("status", ["EN_ATTENTE", "VALIDE"])
      .order("created_at", { ascending: false });
    setBiens((data as unknown as Bien[]) || []);
  }

  useEffect(() => { load(); }, []);

  async function action(id: string, status: string) {
    setLoading(id);
    const supabase = createClient();
    const updates: Record<string, unknown> = { status };
    if (status === "PUBLIE") updates.published_at = new Date().toISOString();
    await supabase.from("biens").update(updates).eq("id", id);
    setLoading(null);
    load();
  }

  return (
    <div>
      <h1 className="text-2xl font-bold text-slate-900 mb-1">Validation des annonces</h1>
      <p className="text-slate-500 text-sm mb-6">Vérifier, valider ou publier les biens soumis par les agents</p>

      <div className="space-y-4">
        {biens.length === 0 && (
          <div className="bg-white rounded-2xl border p-10 text-center text-slate-500">
            Aucune annonce en attente.
          </div>
        )}
        {biens.map((b) => (
          <div key={b.id} className="bg-white rounded-2xl border border-slate-200 p-5">
            <div className="flex flex-wrap justify-between gap-3">
              <div>
                <h3 className="font-semibold text-lg">{b.titre}</h3>
                <p className="text-sm text-slate-500">{b.adresse}</p>
                <p className="text-sm mt-1">
                  <span className="font-bold text-blue-700">{formatPrice(Number(b.prix))}</span>
                  <span className="text-slate-400 mx-2">·</span>
                  {b.type} — {b.transaction}
                </p>
                {b.profiles && (
                  <p className="text-xs text-slate-400 mt-1">Agent : {b.profiles.agent_code || b.profiles.full_name}</p>
                )}
                {b.description && <p className="text-sm text-slate-600 mt-2 line-clamp-2">{b.description}</p>}
              </div>
              <span className={`text-xs font-medium px-2.5 py-1 rounded-full h-fit ${
                b.status === "EN_ATTENTE" ? "bg-orange-100 text-orange-700" : "bg-blue-100 text-blue-700"
              }`}>
                {b.status}
              </span>
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              {b.status === "EN_ATTENTE" && (
                <>
                  <button disabled={loading === b.id} onClick={() => action(b.id, "VALIDE")}
                    className="px-4 py-2 rounded-xl bg-blue-600 text-white text-sm font-medium hover:bg-blue-700 disabled:opacity-50">
                    Valider
                  </button>
                  <button disabled={loading === b.id} onClick={() => action(b.id, "BROUILLON")}
                    className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 text-sm font-medium hover:bg-slate-50">
                    Demander correction
                  </button>
                </>
              )}
              {(b.status === "VALIDE" || b.status === "EN_ATTENTE") && (
                <button disabled={loading === b.id} onClick={() => action(b.id, "PUBLIE")}
                  className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-sm font-medium hover:bg-emerald-700 disabled:opacity-50">
                  Publier
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
