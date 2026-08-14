"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import Link from "next/link";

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
    if (err) {
      setLoading(false);
      setError(err.message);
      return;
    }

    try {
      await fetch("/api/invest/notify-interest", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          projet_id: projetId,
          nom: nom.trim(),
          telephone: telephone.trim(),
          email: email.trim(),
          montant: montant ? Number(montant) : null,
        }),
      });
    } catch { /* */ }

    if (user && montant) {
      await supabase.from("contributions").insert({
        projet_id: projetId,
        user_id: user.id,
        montant: Number(montant),
        status: "INTEREST",
        notes: "Intention PRE_LAUNCH — pas un paiement",
      });
      await supabase.from("investor_profiles").upsert(
        {
          user_id: user.id,
          full_name: nom.trim() || null,
          phone: telephone.trim() || null,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "user_id" }
      );
    }

    setLoading(false);
    setDone(true);
  }

  if (done) {
    return (
      <div className="rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm p-4 space-y-2">
        <p>
          Intérêt enregistré. Ce n&apos;est <strong>pas</strong> un investissement ni un paiement. L&apos;équipe
          KTP vous recontactera.
        </p>
        <Link href="/dashboard/investisseur" className="text-blue-700 underline text-xs">
          Voir mon espace investisseur
        </Link>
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
        placeholder="Montant d'intérêt indicatif (FCFA)"
        value={montant}
        onChange={(e) => setMontant(e.target.value)}
        className="w-full px-4 py-3 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-blue-500"
      />
      <p className="text-[11px] text-slate-500">
        Aucun débit. Paiement en ligne désactivé (PRE_LAUNCH).{" "}
        <Link href="/dashboard/kyc" className="text-blue-600">
          KYC
        </Link>
      </p>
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
