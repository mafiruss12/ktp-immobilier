"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Loader2, ArrowLeft } from "lucide-react";

export default function NouveauBienPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState({
    titre: "",
    description: "",
    prix: "",
    type: "MAISON",
    transaction: "LOCATION",
    adresse: "",
    ville: "",
    quartier: "",
    status: "BROUILLON",
  });

  function set<K extends keyof typeof form>(k: K, v: string) {
    setForm((f) => ({ ...f, [k]: v }));
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    const res = await fetch("/api/biens", {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...form,
        prix: Number(form.prix) || 0,
      }),
    });
    const json = await res.json().catch(() => ({}));
    setLoading(false);
    if (!res.ok) {
      setError(json.error || "Création impossible");
      return;
    }
    // Après création → page détail pour ajouter photos/vidéo
    router.push(json.id ? `/dashboard/biens/${json.id}?new=1` : "/dashboard/biens");
    router.refresh();
  }

  const input =
    "w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500";

  return (
    <div className="max-w-xl">
      <Link
        href="/dashboard/biens"
        className="inline-flex items-center gap-1 text-sm text-slate-500 hover:text-slate-800 mb-4"
      >
        <ArrowLeft className="w-4 h-4" /> Mes biens
      </Link>
      <h1 className="text-2xl font-bold text-slate-900 mb-1">Publier un bien</h1>
      <p className="text-sm text-slate-500 mb-5">
        Étape 1 : informations. Ensuite vous ajouterez photos (min. 6) et 1 vidéo pour demander la
        publication.
      </p>
      {error ? (
        <p className="text-red-700 text-sm mb-3 bg-red-50 border border-red-200 rounded-xl px-3 py-2">
          {error}
        </p>
      ) : null}
      <form onSubmit={onSubmit} className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div>
          <label className="text-xs font-medium text-slate-600">Titre *</label>
          <input
            required
            className={input}
            placeholder="Ex. Villa 4 pièces à Cocody"
            value={form.titre}
            onChange={(e) => set("titre", e.target.value)}
          />
        </div>
        <div>
          <label className="text-xs font-medium text-slate-600">Description</label>
          <textarea
            className={input + " min-h-[100px]"}
            placeholder="Points forts, état, accès…"
            value={form.description}
            onChange={(e) => set("description", e.target.value)}
          />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-xs font-medium text-slate-600">Prix (F CFA)</label>
            <input
              className={input}
              inputMode="numeric"
              placeholder="0"
              value={form.prix}
              onChange={(e) => set("prix", e.target.value)}
            />
          </div>
          <div>
            <label className="text-xs font-medium text-slate-600">Transaction</label>
            <select
              className={input}
              value={form.transaction}
              onChange={(e) => set("transaction", e.target.value)}
            >
              <option value="LOCATION">Location</option>
              <option value="VENTE">Vente</option>
            </select>
          </div>
        </div>
        <div>
          <label className="text-xs font-medium text-slate-600">Type</label>
          <select className={input} value={form.type} onChange={(e) => set("type", e.target.value)}>
            <option value="MAISON">Maison</option>
            <option value="APPARTEMENT">Appartement</option>
            <option value="TERRAIN">Terrain</option>
            <option value="COMMERCE">Commerce</option>
            <option value="AUTRE">Autre</option>
          </select>
        </div>
        <div>
          <label className="text-xs font-medium text-slate-600">Adresse / repère</label>
          <input
            className={input}
            placeholder="Rue, proche de…"
            value={form.adresse}
            onChange={(e) => set("adresse", e.target.value)}
          />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-xs font-medium text-slate-600">Ville</label>
            <input
              className={input}
              placeholder="Abidjan"
              value={form.ville}
              onChange={(e) => set("ville", e.target.value)}
            />
          </div>
          <div>
            <label className="text-xs font-medium text-slate-600">Quartier</label>
            <input
              className={input}
              placeholder="Cocody, Yopougon…"
              value={form.quartier}
              onChange={(e) => set("quartier", e.target.value)}
            />
          </div>
        </div>
        <div>
          <label className="text-xs font-medium text-slate-600">Statut</label>
          <select
            className={input}
            value={form.status}
            onChange={(e) => set("status", e.target.value)}
          >
            <option value="BROUILLON">Brouillon (je complète plus tard)</option>
            <option value="PUBLIE">Publier dès que les médias sont prêts</option>
          </select>
          <p className="text-xs text-slate-400 mt-1">
            Pas de validation admin. Pour être visible en ligne : min. 6 photos + 1 vidéo sur la fiche suivante, puis statut « Publié ».
          </p>
        </div>
        <button
          disabled={loading}
          className="w-full rounded-xl bg-blue-600 hover:bg-blue-500 text-white px-4 py-3 font-semibold flex items-center justify-center gap-2 disabled:opacity-60"
        >
          {loading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" /> Enregistrement…
            </>
          ) : (
            "Enregistrer et ajouter les médias"
          )}
        </button>
      </form>
    </div>
  );
}
