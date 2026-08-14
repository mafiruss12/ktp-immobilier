"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export default function PayerPage() {
  const params = useParams();
  const projetId = String(params?.id || "");
  const [txFromUrl, setTxFromUrl] = useState("");
  const [amount, setAmount] = useState("50000");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [statusMsg, setStatusMsg] = useState("");
  const [titre, setTitre] = useState("");

  useEffect(() => {
    try {
      const q = new URLSearchParams(window.location.search);
      setTxFromUrl(q.get("tx") || "");
    } catch { /* */ }
    (async () => {
      const supabase = createClient();
      const { data: p } = await supabase
        .from("projets_invest")
        .select("titre")
        .eq("id", projetId)
        .maybeSingle();
      if (p) setTitre(p.titre);
      const { data: { user } } = await supabase.auth.getUser();
      if (user?.email) setName(user.email);
      if (txFromUrl) {
        setStatusMsg(
          `Retour paiement — transaction ${txFromUrl}. La confirmation définitive arrive via le serveur de paiement (quelques minutes).`
        );
      }
    })();
  }, [projetId, txFromUrl]);

  async function payer(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    const res = await fetch("/api/invest/payment", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        projet_id: projetId,
        amount: Number(amount),
        customer_name: name,
        customer_phone: phone,
      }),
    });
    const data = await res.json().catch(() => ({}));
    setLoading(false);
    if (!res.ok) {
      setError(data.error || "Paiement impossible");
      return;
    }
    if (data.payment_url) {
      window.location.href = data.payment_url;
      return;
    }
    setError(data.error || "URL de paiement absente");
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="bg-white border-b">
        <div className="max-w-lg mx-auto px-4 h-14 flex items-center">
          <Link href={`/invest/${projetId}`} className="text-sm text-blue-700">
            ← Retour projet
          </Link>
        </div>
      </header>
      <main className="max-w-lg mx-auto px-4 py-8 space-y-4">
        <h1 className="text-xl font-bold">Investir — {titre || "Projet"}</h1>
        <div className="text-xs text-amber-900 bg-amber-50 border border-amber-200 rounded-xl p-3">
          Capital non garanti. Paiement via agrégateur (CinetPay) — Orange Money, Wave, MTN, Visa…
          KTP n&apos;est pas un établissement de paiement. Cadre : cercle / contrats à valider avec
          votre conseil.
        </div>
        {statusMsg && (
          <p className="text-sm text-blue-800 bg-blue-50 border border-blue-100 rounded-xl p-3">
            {statusMsg}
          </p>
        )}
        <form onSubmit={payer} className="bg-white border rounded-2xl p-5 space-y-3">
          <input
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Nom complet"
            className="w-full border rounded-xl px-3 py-2.5"
          />
          <input
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="Téléphone Mobile Money (+225…)"
            className="w-full border rounded-xl px-3 py-2.5"
          />
          <input
            required
            type="number"
            min={1000}
            step={1000}
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="Montant XOF"
            className="w-full border rounded-xl px-3 py-2.5"
          />
          {error && <p className="text-xs text-red-600">{error}</p>}
          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-xl bg-orange-500 text-white font-semibold disabled:opacity-50"
          >
            {loading ? "Redirection…" : "Payer avec CinetPay"}
          </button>
        </form>
        <p className="text-xs text-slate-500">
          Sans clés <code>CINETPAY_API_KEY</code> / <code>CINETPAY_SITE_ID</code> sur Vercel, le
          paiement renvoie une erreur de configuration (503).
        </p>
      </main>
    </div>
  );
}
