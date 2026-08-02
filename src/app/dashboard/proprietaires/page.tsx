"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Plus, Phone, MessageCircle } from "lucide-react";

type Prop = {
  id: string;
  nom: string;
  prenoms: string | null;
  telephone: string;
  whatsapp: string | null;
  adresse: string | null;
  niveau_fiabilite: string;
  notes_internes: string | null;
};

export default function ProprietairesPage() {
  const [list, setList] = useState<Prop[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({ nom: "", prenoms: "", telephone: "", whatsapp: "", adresse: "", notes_internes: "", niveau_fiabilite: "MOYEN" });

  async function load() {
    const supabase = createClient();
    const { data } = await supabase.from("proprietaires").select("*").order("created_at", { ascending: false });
    setList(data || []);
  }

  useEffect(() => { load(); }, []);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();
    await supabase.from("proprietaires").insert({
      ...form,
      created_by: user?.id,
      assigned_agent_id: user?.id,
    });
    setLoading(false);
    setShowForm(false);
    setForm({ nom: "", prenoms: "", telephone: "", whatsapp: "", adresse: "", notes_internes: "", niveau_fiabilite: "MOYEN" });
    load();
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Propriétaires (CRM)</h1>
          <p className="text-slate-500 text-sm">Données internes — jamais visibles aux clients</p>
        </div>
        <button onClick={() => setShowForm(!showForm)}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-medium hover:bg-blue-700">
          <Plus className="w-4 h-4" /> Ajouter
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleCreate} className="bg-white rounded-2xl border border-slate-200 p-6 mb-6 space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="text-sm font-medium text-slate-700">Nom *</label>
              <input required value={form.nom} onChange={(e) => setForm({ ...form, nom: e.target.value })}
                className="mt-1 w-full px-3 py-2 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
            <div>
              <label className="text-sm font-medium text-slate-700">Prénoms</label>
              <input value={form.prenoms} onChange={(e) => setForm({ ...form, prenoms: e.target.value })}
                className="mt-1 w-full px-3 py-2 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
            <div>
              <label className="text-sm font-medium text-slate-700">Téléphone *</label>
              <input required value={form.telephone} onChange={(e) => setForm({ ...form, telephone: e.target.value })}
                className="mt-1 w-full px-3 py-2 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
            <div>
              <label className="text-sm font-medium text-slate-700">WhatsApp</label>
              <input value={form.whatsapp} onChange={(e) => setForm({ ...form, whatsapp: e.target.value })}
                className="mt-1 w-full px-3 py-2 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
          </div>
          <div>
            <label className="text-sm font-medium text-slate-700">Adresse</label>
            <input value={form.adresse} onChange={(e) => setForm({ ...form, adresse: e.target.value })}
              className="mt-1 w-full px-3 py-2 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-blue-500" />
          </div>
          <div>
            <label className="text-sm font-medium text-slate-700">Notes internes</label>
            <textarea value={form.notes_internes} onChange={(e) => setForm({ ...form, notes_internes: e.target.value })} rows={2}
              className="mt-1 w-full px-3 py-2 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-blue-500 resize-none" />
          </div>
          <div>
            <label className="text-sm font-medium text-slate-700">Fiabilité</label>
            <select value={form.niveau_fiabilite} onChange={(e) => setForm({ ...form, niveau_fiabilite: e.target.value })}
              className="mt-1 w-full px-3 py-2 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-blue-500">
              <option value="FAIBLE">Faible</option>
              <option value="MOYEN">Moyen</option>
              <option value="ELEVE">Élevé</option>
              <option value="EXCELLENT">Excellent</option>
            </select>
          </div>
          <button type="submit" disabled={loading}
            className="px-6 py-2.5 rounded-xl bg-orange-500 text-white font-medium hover:bg-orange-600 disabled:opacity-50">
            {loading ? "..." : "Enregistrer"}
          </button>
        </form>
      )}

      <div className="grid gap-3">
        {list.length === 0 && (
          <div className="bg-white rounded-2xl border p-10 text-center text-slate-500">Aucun propriétaire.</div>
        )}
        {list.map((p) => (
          <div key={p.id} className="bg-white rounded-2xl border border-slate-200 p-5">
            <div className="flex justify-between items-start">
              <div>
                <h3 className="font-semibold text-slate-900">{p.nom} {p.prenoms || ""}</h3>
                <div className="flex flex-wrap gap-4 mt-2 text-sm text-slate-600">
                  <span className="flex items-center gap-1"><Phone className="w-3.5 h-3.5" /> {p.telephone}</span>
                  {p.whatsapp && <span className="flex items-center gap-1"><MessageCircle className="w-3.5 h-3.5" /> {p.whatsapp}</span>}
                </div>
                {p.adresse && <p className="text-sm text-slate-500 mt-1">{p.adresse}</p>}
                {p.notes_internes && <p className="text-xs text-slate-400 mt-2 italic">{p.notes_internes}</p>}
              </div>
              <span className="text-xs font-medium px-2.5 py-1 rounded-full bg-slate-100 text-slate-600">{p.niveau_fiabilite}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
