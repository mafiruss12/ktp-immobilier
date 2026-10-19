"use client";

import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

export default function RecherchePrefsPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState("");
  const [form, setForm] = useState({
    budget_min: "",
    budget_max: "",
    ville: "",
    quartier: "",
    transaction: "",
    type: "",
  });

  useEffect(() => {
    (async () => {
      const res = await fetch("/api/search-prefs", { credentials: "include" });
      const j = await res.json().catch(() => ({}));
      const p = j.prefs || {};
      setForm({
        budget_min: p.budget_min != null ? String(p.budget_min) : "",
        budget_max: p.budget_max != null ? String(p.budget_max) : "",
        ville: p.ville || "",
        quartier: p.quartier || "",
        transaction: p.transaction || "",
        type: p.type || "",
      });
      setLoading(false);
    })();
  }, []);

  async function onSave(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMsg("");
    const res = await fetch("/api/search-prefs", {
      method: "PUT",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        budget_min: form.budget_min ? Number(form.budget_min) : null,
        budget_max: form.budget_max ? Number(form.budget_max) : null,
        ville: form.ville,
        quartier: form.quartier,
        transaction: form.transaction,
        type: form.type,
      }),
    });
    setSaving(false);
    if (!res.ok) {
      setMsg("Enregistrement impossible");
      return;
    }
    setMsg("Critères enregistrés");
    const q = new URLSearchParams();
    if (form.ville) q.set("ville", form.ville);
    if (form.transaction) q.set("transaction", form.transaction);
    if (form.budget_max) q.set("max", form.budget_max);
    router.push(`/annonces?${q.toString()}`);
  }

  const input =
    "w-full border border-slate-200 rounded-xl px-3 py-2.5 text-sm focus:ring-2 focus:ring-blue-500/30 outline-none";

  if (loading) return <p className="text-slate-500">Chargement…</p>;

  return (
    <div className="max-w-lg">
      <h1 className="text-2xl font-bold text-slate-900 mb-1">Ma recherche</h1>
      <p className="text-sm text-slate-500 mb-6">
        Ces critères servent à filtrer le catalogue. Ils ne créent pas d&apos;annonce à votre nom.
      </p>
      <form onSubmit={onSave} className="space-y-3 rounded-2xl border bg-white p-5">
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-xs text-slate-600">Budget min (F)</label>
            <input className={input} value={form.budget_min} onChange={(e) => setForm({ ...form, budget_min: e.target.value })} inputMode="numeric" />
          </div>
          <div>
            <label className="text-xs text-slate-600">Budget max (F)</label>
            <input className={input} value={form.budget_max} onChange={(e) => setForm({ ...form, budget_max: e.target.value })} inputMode="numeric" />
          </div>
        </div>
        <div>
          <label className="text-xs text-slate-600">Ville</label>
          <input className={input} value={form.ville} onChange={(e) => setForm({ ...form, ville: e.target.value })} placeholder="Abidjan, Bouaké…" />
        </div>
        <div>
          <label className="text-xs text-slate-600">Quartier</label>
          <input className={input} value={form.quartier} onChange={(e) => setForm({ ...form, quartier: e.target.value })} />
        </div>
        <div>
          <label className="text-xs text-slate-600">Transaction</label>
          <select className={input} value={form.transaction} onChange={(e) => setForm({ ...form, transaction: e.target.value })}>
            <option value="">Indifférent</option>
            <option value="LOCATION">Location</option>
            <option value="VENTE">Vente</option>
          </select>
        </div>
        <div>
          <label className="text-xs text-slate-600">Type de bien</label>
          <select className={input} value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
            <option value="">Indifférent</option>
            <option value="MAISON">Maison</option>
            <option value="APPARTEMENT">Appartement</option>
            <option value="TERRAIN">Terrain</option>
            <option value="STUDIO">Studio</option>
          </select>
        </div>
        {msg ? <p className="text-sm text-emerald-700">{msg}</p> : null}
        <button disabled={saving} className="w-full rounded-xl bg-blue-600 text-white font-semibold py-3 disabled:opacity-60">
          {saving ? "…" : "Enregistrer et voir les annonces"}
        </button>
      </form>
      <Link href="/annonces" className="inline-block mt-4 text-sm text-blue-600 font-medium">
        Catalogue sans filtre →
      </Link>
    </div>
  );
}
