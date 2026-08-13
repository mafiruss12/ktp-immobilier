"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";

type Projet = {
  id: string;
  titre: string;
  status: string;
  montant_cible: number;
  montant_engage: number;
  published_at: string | null;
};

type Interet = {
  id: string;
  projet_id: string;
  nom: string | null;
  telephone: string | null;
  email: string | null;
  montant_souhaite: number | null;
  status: string;
  created_at: string;
};

const STATUSES = ["BROUILLON", "EN_REVUE", "OUVERT", "COMPLET", "EN_COURS", "CLOTURE", "ANNULE"];

export default function DashboardInvestPage() {
  const [projets, setProjets] = useState<Projet[]>([]);
  const [interets, setInterets] = useState<Interet[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [form, setForm] = useState({
    titre: "",
    description: "",
    montant_cible: "",
    montant_min_part: "",
    duree_mois: "",
    usage_fonds: "",
    risques_texte: "",
    status: "BROUILLON",
    cover_url: "",
  });
  const [saving, setSaving] = useState(false);

  async function load() {
    setLoading(true);
    const supabase = createClient();
    const { data: p, error: e1 } = await supabase
      .from("projets_invest")
      .select("id, titre, status, montant_cible, montant_engage, published_at")
      .order("created_at", { ascending: false });
    if (e1) setError(e1.message);
    setProjets((p as Projet[]) || []);
    const { data: i } = await supabase
      .from("interets_invest")
      .select("id, projet_id, nom, telephone, email, montant_souhaite, status, created_at")
      .order("created_at", { ascending: false })
      .limit(50);
    setInterets((i as Interet[]) || []);
    setLoading(false);
  }

  useEffect(() => {
    load();
  }, []);

  async function createProjet(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError("");
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    const status = form.status;
    const { error: err } = await supabase.from("projets_invest").insert({
      titre: form.titre.trim(),
      description: form.description.trim() || null,
      montant_cible: Number(form.montant_cible) || 0,
      montant_min_part: Number(form.montant_min_part) || 0,
      duree_mois: form.duree_mois ? Number(form.duree_mois) : null,
      usage_fonds: form.usage_fonds.trim() || null,
      risques_texte: form.risques_texte.trim() || null,
      status,
      cover_url: form.cover_url.trim() || null,
      published_at: status === "OUVERT" ? new Date().toISOString() : null,
      created_by: user?.id || null,
    });
    setSaving(false);
    if (err) {
      setError(err.message);
      return;
    }
    setForm({
      titre: "",
      description: "",
      montant_cible: "",
      montant_min_part: "",
      duree_mois: "",
      usage_fonds: "",
      risques_texte: "",
      status: "BROUILLON",
      cover_url: "",
    });
    await load();
  }

  async function setStatus(id: string, status: string) {
    const supabase = createClient();
    const patch: Record<string, unknown> = { status, updated_at: new Date().toISOString() };
    if (status === "OUVERT") patch.published_at = new Date().toISOString();
    const { error: err } = await supabase.from("projets_invest").update(patch).eq("id", id);
    if (err) setError(err.message);
    await load();
  }

  return (
    <div className="max-w-4xl space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">KTP Invest</h1>
        <p className="text-sm text-slate-500 mt-1">
          Même plateforme que KTP Immobilier — projets, intérêts, suivi. Pas de paiement auto en v1.
        </p>
        <Link href="/invest" className="text-sm text-blue-600 hover:underline mt-1 inline-block">
          Voir la page publique →
        </Link>
      </div>

      {error && (
        <div className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-xl px-4 py-3">
          {error}
        </div>
      )}

      <form onSubmit={createProjet} className="bg-white border rounded-2xl p-5 space-y-3">
        <h2 className="font-semibold text-slate-900">Nouveau projet</h2>
        <input
          required
          placeholder="Titre *"
          value={form.titre}
          onChange={(e) => setForm({ ...form, titre: e.target.value })}
          className="w-full px-3 py-2.5 rounded-xl border border-slate-200 outline-none"
        />
        <textarea
          placeholder="Description"
          rows={3}
          value={form.description}
          onChange={(e) => setForm({ ...form, description: e.target.value })}
          className="w-full px-3 py-2.5 rounded-xl border border-slate-200 outline-none"
        />
        <div className="grid sm:grid-cols-3 gap-3">
          <input
            required
            type="number"
            placeholder="Montant cible *"
            value={form.montant_cible}
            onChange={(e) => setForm({ ...form, montant_cible: e.target.value })}
            className="px-3 py-2.5 rounded-xl border border-slate-200 outline-none"
          />
          <input
            type="number"
            placeholder="Part minimum"
            value={form.montant_min_part}
            onChange={(e) => setForm({ ...form, montant_min_part: e.target.value })}
            className="px-3 py-2.5 rounded-xl border border-slate-200 outline-none"
          />
          <input
            type="number"
            placeholder="Durée (mois)"
            value={form.duree_mois}
            onChange={(e) => setForm({ ...form, duree_mois: e.target.value })}
            className="px-3 py-2.5 rounded-xl border border-slate-200 outline-none"
          />
        </div>
        <textarea
          placeholder="Usage des fonds"
          rows={2}
          value={form.usage_fonds}
          onChange={(e) => setForm({ ...form, usage_fonds: e.target.value })}
          className="w-full px-3 py-2.5 rounded-xl border border-slate-200 outline-none"
        />
        <textarea
          placeholder="Risques / disclaimer"
          rows={2}
          value={form.risques_texte}
          onChange={(e) => setForm({ ...form, risques_texte: e.target.value })}
          className="w-full px-3 py-2.5 rounded-xl border border-slate-200 outline-none"
        />
        <input
          placeholder="URL image de couverture (optionnel)"
          value={form.cover_url}
          onChange={(e) => setForm({ ...form, cover_url: e.target.value })}
          className="w-full px-3 py-2.5 rounded-xl border border-slate-200 outline-none"
        />
        <select
          value={form.status}
          onChange={(e) => setForm({ ...form, status: e.target.value })}
          className="w-full px-3 py-2.5 rounded-xl border border-slate-200 outline-none"
        >
          {STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
        <button
          type="submit"
          disabled={saving}
          className="px-4 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-medium hover:bg-blue-700 disabled:opacity-50"
        >
          {saving ? "Création…" : "Créer le projet"}
        </button>
      </form>

      <div>
        <h2 className="font-semibold text-slate-900 mb-3">Projets ({projets.length})</h2>
        {loading ? (
          <p className="text-sm text-slate-500">Chargement…</p>
        ) : (
          <div className="space-y-3">
            {projets.map((p) => (
              <div key={p.id} className="bg-white border rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="font-medium text-slate-900">{p.titre}</p>
                  <p className="text-xs text-slate-500">
                    {p.status} · cible {Number(p.montant_cible).toLocaleString("fr-FR")} FCFA
                  </p>
                  <Link href={`/invest/${p.id}`} className="text-xs text-blue-600 hover:underline">
                    Page publique
                  </Link>
                </div>
                <select
                  value={p.status}
                  onChange={(e) => setStatus(p.id, e.target.value)}
                  className="text-sm px-2 py-1.5 rounded-lg border border-slate-200"
                >
                  {STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
            ))}
          </div>
        )}
      </div>

      <div>
        <h2 className="font-semibold text-slate-900 mb-3">Intérêts récents</h2>
        <div className="bg-white border rounded-2xl divide-y">
          {interets.length === 0 && (
            <p className="p-4 text-sm text-slate-500">Aucun intérêt pour l&apos;instant.</p>
          )}
          {interets.map((i) => (
            <div key={i.id} className="p-3 text-sm">
              <p className="font-medium text-slate-900">{i.nom || "—"}</p>
              <p className="text-xs text-slate-500">
                {i.telephone || i.email || "—"} ·{" "}
                {i.montant_souhaite
                  ? Number(i.montant_souhaite).toLocaleString("fr-FR") + " FCFA"
                  : "montant n/c"}{" "}
                · {i.status}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
