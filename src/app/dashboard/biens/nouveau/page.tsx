"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import Link from "next/link";

export default function NouveauBienPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [proprietaires, setProprietaires] = useState<{ id: string; nom: string; prenoms: string | null }[]>([]);
  const [form, setForm] = useState({
    titre: "",
    description: "",
    prix: "",
    type: "MAISON",
    sous_type: "STUDIO",
    transaction: "LOCATION",
    adresse: "",
    latitude: "",
    longitude: "",
    proprietaire_id: "",
  });

  useEffect(() => {
    const supabase = createClient();
    supabase.from("proprietaires").select("id, nom, prenoms").then(({ data }) => {
      setProprietaires(data || []);
    });
  }, []);

  function set(key: string, value: string) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  async function handleSubmit(e: React.FormEvent, asDraft = true) {
    e.preventDefault();
    setError("");
    setLoading(true);
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    const { data, error: err } = await supabase.from("biens").insert({
      titre: form.titre,
      description: form.description || null,
      prix: Number(form.prix),
      type: form.type,
      sous_type: form.sous_type,
      transaction: form.transaction,
      adresse: form.adresse,
      latitude: form.latitude ? Number(form.latitude) : null,
      longitude: form.longitude ? Number(form.longitude) : null,
      proprietaire_id: form.proprietaire_id,
      agent_id: user.id,
      status: asDraft ? "BROUILLON" : "EN_ATTENTE",
    }).select("id").single();

    setLoading(false);
    if (err) {
      setError(err.message);
      return;
    }
    router.push(`/dashboard/biens/${data.id}`);
    router.refresh();
  }

  const maisonSubtypes = ["STUDIO", "2_PIECES", "3_PIECES", "VILLA", "DUPLEX"];
  const terrainSubtypes = ["RESIDENTIEL", "AGRICOLE", "COMMERCIAL"];

  return (
    <div className="max-w-2xl">
      <div className="mb-6">
        <Link href="/dashboard/biens" className="text-sm text-blue-600 hover:underline">← Retour</Link>
        <h1 className="text-2xl font-bold text-slate-900 mt-2">Ajouter un bien</h1>
      </div>

      <form className="bg-white rounded-2xl border border-slate-200 p-6 space-y-5">
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Titre *</label>
          <input required value={form.titre} onChange={(e) => set("titre", e.target.value)}
            className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none" placeholder="Studio moderne à Ebimpé" />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Description</label>
          <textarea value={form.description} onChange={(e) => set("description", e.target.value)} rows={4}
            className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:ring-2 focus:ring-blue-500 outline-none resize-none" />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Prix (FCFA) *</label>
            <input required type="number" value={form.prix} onChange={(e) => set("prix", e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:ring-2 focus:ring-blue-500 outline-none" />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Transaction *</label>
            <select value={form.transaction} onChange={(e) => set("transaction", e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:ring-2 focus:ring-blue-500 outline-none">
              <option value="LOCATION">Location</option>
              <option value="VENTE">Vente</option>
            </select>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Type *</label>
            <select value={form.type} onChange={(e) => {
              set("type", e.target.value);
              set("sous_type", e.target.value === "MAISON" ? "STUDIO" : "RESIDENTIEL");
            }} className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:ring-2 focus:ring-blue-500 outline-none">
              <option value="MAISON">Maison</option>
              <option value="TERRAIN">Terrain</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Sous-type</label>
            <select value={form.sous_type} onChange={(e) => set("sous_type", e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:ring-2 focus:ring-blue-500 outline-none">
              {(form.type === "MAISON" ? maisonSubtypes : terrainSubtypes).map((s) => (
                <option key={s} value={s}>{s.replace("_", " ")}</option>
              ))}
            </select>
          </div>
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Adresse *</label>
          <input required value={form.adresse} onChange={(e) => set("adresse", e.target.value)}
            className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:ring-2 focus:ring-blue-500 outline-none" placeholder="Anyama-Ebimpé, près du marché" />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Latitude (GPS)</label>
            <input type="number" step="any" value={form.latitude} onChange={(e) => set("latitude", e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:ring-2 focus:ring-blue-500 outline-none" placeholder="5.494..." />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Longitude (GPS)</label>
            <input type="number" step="any" value={form.longitude} onChange={(e) => set("longitude", e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:ring-2 focus:ring-blue-500 outline-none" placeholder="-4.017..." />
          </div>
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Propriétaire *</label>
          <select required value={form.proprietaire_id} onChange={(e) => set("proprietaire_id", e.target.value)}
            className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:ring-2 focus:ring-blue-500 outline-none">
            <option value="">Sélectionner...</option>
            {proprietaires.map((p) => (
              <option key={p.id} value={p.id}>{p.nom} {p.prenoms || ""}</option>
            ))}
          </select>
          <Link href="/dashboard/proprietaires?new=1" className="text-xs text-blue-600 mt-1 inline-block hover:underline">
            + Créer un propriétaire
          </Link>
        </div>

        {error && <div className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-xl px-4 py-3">{error}</div>}

        <div className="flex gap-3 pt-2">
          <button type="button" disabled={loading} onClick={(e) => handleSubmit(e, true)}
            className="flex-1 py-3 rounded-xl border border-slate-200 text-slate-700 font-medium hover:bg-slate-50 transition disabled:opacity-50">
            Enregistrer brouillon
          </button>
          <button type="button" disabled={loading} onClick={(e) => handleSubmit(e, false)}
            className="flex-1 py-3 rounded-xl bg-orange-500 text-white font-medium hover:bg-orange-600 transition disabled:opacity-50">
            {loading ? "..." : "Soumettre pour validation"}
          </button>
        </div>
      </form>
    </div>
  );
}
