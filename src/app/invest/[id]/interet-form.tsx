"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

export function InteretForm({ projetId }: { projetId: string }) {
  const [nom, setNom] = useState("");
  const [email, setEmail] = useState("");
  const [telephone, setTelephone] = useState("");
  const [montant, setMontant] = useState("");
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    const { error: err } = await supabase.from("interets_invest").insert({
      projet_id: projetId,
      user_id: user?.id || null,
      nom: nom.trim(),
      email: email.trim() || null,
      telephone: telephone.trim() || null,
      montant_souhaite: montant ? Number(montant) : null,
      status: "INTERET",
    });
    setLoading(false);
    if (err) {
      setError(err.message);
      return;
    }
    setDone(true);
  }

  if (done) {
    return (
      <div className="rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm p-4">
        Intérêt enregistré. L&apos;équipe KTP vous recontactera. Ceci n&apos;est pas un paiement ni un
        engagement définitif.
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="space-y-3">
      <input
        required
        placeholder="Nom complet *"
        value={nom}
        onChange={(e) => setNom(e.target.value)}
        className="w-full px-4 py-3 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-blue-500"
      />
      <input
        type="email"
        placeholder="Email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        className="w-full px-4 py-3 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-blue-500"
      />
      <input
        placeholder="WhatsApp (+225…)"
        value={telephone}
        onChange={(e) => setTelephone(e.target.value)}
        className="w-full px-4 py-3 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-blue-500"
      />
      <input
        type="number"
        min={0}
        placeholder="Montant souhaité (FCFA)"
        value={montant}
        onChange={(e) => setMontant(e.target.value)}
        className="w-full px-4 py-3 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-blue-500"
      />
      {error && <p className="text-xs text-red-600">{error}</p>}
      <button
        type="submit"
        disabled={loading}
        className="w-full py-3 rounded-xl bg-orange-500 text-white font-semibold hover:bg-orange-600 disabled:opacity-50"
      >
        {loading ? "Envoi…" : "Manifeste mon intérêt"}
      </button>
    </form>
  );
}
