"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";

export default function PayerPage() {
  const params = useParams();
  const id = String(params?.id || "");
  const [amount, setAmount] = useState("");
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setMsg("");
    setErr("");
    const res = await fetch("/api/invest/payment", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ project_id: id, amount: Number(amount) }),
    });
    const json = await res.json();
    setLoading(false);
    if (!res.ok) {
      setErr(json.error || "Erreur");
      return;
    }
    setMsg(json.message || "Enregistré");
  }

  return (
    <div className="max-w-lg mx-auto p-6">
      <Link href={`/invest/${id}`} className="text-sm text-blue-600">← Projet</Link>
      <h1 className="text-xl font-bold mt-3 mb-2">Paiement / apport</h1>
      <p className="text-slate-500 text-sm mb-4">
        Enregistrement Firebase (validation manuelle). CinetPay pourra remplacer cette étape.
      </p>
      {msg ? <p className="text-sm text-emerald-600 mb-2">{msg}</p> : null}
      {err ? <p className="text-sm text-red-600 mb-2">{err}</p> : null}
      <form onSubmit={onSubmit} className="space-y-3">
        <input
          className="w-full border rounded-xl px-3 py-2"
          type="number"
          min={1}
          required
          placeholder="Montant (FCFA)"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
        />
        <button disabled={loading} className="w-full rounded-xl bg-blue-600 text-white py-2.5 font-medium">
          {loading ? "…" : "Enregistrer mon apport"}
        </button>
      </form>
    </div>
  );
}
