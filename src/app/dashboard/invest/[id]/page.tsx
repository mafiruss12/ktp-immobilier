"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import {
  REQUIRED_RISK_CATEGORIES,
  RISK_LABELS,
  canOpenProjectForInterest,
  DEFAULT_DISCLAIMER,
} from "@/lib/invest/regulatory";

type Risk = { id: string; category: string; description: string; severity: string };
type Doc = { id: string; nom: string; doc_type: string; url: string | null; visibility: string };

export default function EditProjetInvestPage() {
  const params = useParams();
  const id = String(params?.id || "");
  const [titre, setTitre] = useState("");
  const [status, setStatus] = useState("");
  const [risks, setRisks] = useState<Risk[]>([]);
  const [docs, setDocs] = useState<Doc[]>([]);
  const [error, setError] = useState("");
  const [ok, setOk] = useState("");
  const [docForm, setDocForm] = useState({ nom: "", url: "", doc_type: "INFO", visibility: "PUBLIC" });
  const [loading, setLoading] = useState(true);

  async function load() {
    setLoading(true);
    const supabase = createClient();
    const { data: p } = await supabase.from("projets_invest").select("*").eq("id", id).maybeSingle();
    if (!p) {
      setError("Projet introuvable");
      setLoading(false);
      return;
    }
    setTitre(p.titre);
    setStatus(p.status);
    const { data: r } = await supabase.from("project_risks").select("*").eq("projet_id", id);
    setRisks((r as Risk[]) || []);
    // ensure all categories exist
    const existing = new Set((r || []).map((x: Risk) => x.category));
    const missing = REQUIRED_RISK_CATEGORIES.filter((c) => !existing.has(c));
    if (missing.length) {
      await supabase.from("project_risks").upsert(
        missing.map((category) => ({
          projet_id: id,
          category,
          description: "À compléter avant publication.",
          severity: "MOYEN",
        })),
        { onConflict: "projet_id,category" }
      );
      const { data: r2 } = await supabase.from("project_risks").select("*").eq("projet_id", id);
      setRisks((r2 as Risk[]) || []);
    }
    const { data: d } = await supabase.from("project_documents").select("*").eq("projet_id", id);
    setDocs((d as Doc[]) || []);
    setLoading(false);
  }

  useEffect(() => {
    if (id) load();
  }, [id]);

  async function saveRisk(risk: Risk) {
    const supabase = createClient();
    await supabase
      .from("project_risks")
      .update({ description: risk.description, severity: risk.severity })
      .eq("id", risk.id);
    setOk("Risque enregistré");
  }

  async function publish() {
    setError("");
    setOk("");
    const filled = risks.filter((r) => r.description && !r.description.includes("À compléter"));
    const gate = canOpenProjectForInterest(
      filled.length >= REQUIRED_RISK_CATEGORIES.length,
      filled.length
    );
    if (!gate.ok) {
      setError(gate.reason);
      return;
    }
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    const { error: err } = await supabase
      .from("projets_invest")
      .update({
        status: "OUVERT",
        risks_complete: true,
        published_at: new Date().toISOString(),
        disclaimer: DEFAULT_DISCLAIMER,
      })
      .eq("id", id);
    if (err) {
      setError(err.message);
      return;
    }
    await supabase.from("audit_logs").insert({
      actor_id: user?.id,
      action: "PROJECT_PUBLISHED",
      entity_type: "projets_invest",
      entity_id: id,
      new_value: { status: "OUVERT" },
    });
    setStatus("OUVERT");
    setOk("Publié — ouvert à l'intérêt uniquement (pas de paiement).");
  }

  async function addDoc(e: React.FormEvent) {
    e.preventDefault();
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    const { error: err } = await supabase.from("project_documents").insert({
      projet_id: id,
      nom: docForm.nom.trim(),
      url: docForm.url.trim() || null,
      doc_type: docForm.doc_type,
      visibility: docForm.visibility,
      created_by: user?.id,
    });
    if (err) {
      setError(err.message);
      return;
    }
    setDocForm({ nom: "", url: "", doc_type: "INFO", visibility: "PUBLIC" });
    await load();
  }

  if (loading) return <p className="text-sm text-slate-500 p-6">Chargement…</p>;

  return (
    <div className="max-w-3xl space-y-6 pb-10">
      <div>
        <Link href="/dashboard/invest" className="text-sm text-blue-600 hover:underline">
          ← KTP Invest
        </Link>
        <h1 className="text-xl font-bold mt-2">{titre}</h1>
        <p className="text-sm text-slate-500">Statut : {status}</p>
      </div>

      {error && <div className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-xl p-3">{error}</div>}
      {ok && <div className="text-sm text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-xl p-3">{ok}</div>}

      <section className="bg-white border rounded-2xl p-5 space-y-4">
        <h2 className="font-semibold">Risques obligatoires ({REQUIRED_RISK_CATEGORIES.length})</h2>
        {risks.map((r) => (
          <div key={r.id} className="border rounded-xl p-3 space-y-2">
            <p className="text-sm font-medium">{RISK_LABELS[r.category] || r.category}</p>
            <textarea
              rows={2}
              value={r.description}
              onChange={(e) =>
                setRisks((prev) =>
                  prev.map((x) => (x.id === r.id ? { ...x, description: e.target.value } : x))
                )
              }
              className="w-full px-3 py-2 rounded-lg border text-sm outline-none"
            />
            <div className="flex gap-2 items-center">
              <select
                value={r.severity}
                onChange={(e) =>
                  setRisks((prev) =>
                    prev.map((x) => (x.id === r.id ? { ...x, severity: e.target.value } : x))
                  )
                }
                className="text-sm border rounded-lg px-2 py-1"
              >
                {["FAIBLE", "MOYEN", "ELEVE", "CRITIQUE"].map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => saveRisk(r)}
                className="text-sm px-3 py-1 rounded-lg bg-slate-900 text-white"
              >
                Sauver
              </button>
            </div>
          </div>
        ))}
        <button
          type="button"
          onClick={publish}
          className="w-full py-3 rounded-xl bg-orange-500 text-white font-semibold hover:bg-orange-600"
        >
          Publier (OUVERT à l&apos;intérêt)
        </button>
      </section>

      <section className="bg-white border rounded-2xl p-5 space-y-3">
        <h2 className="font-semibold">Documents (A3)</h2>
        <p className="text-xs text-slate-500">
          PUBLIC = visible sur la fiche. PRIVATE = admin seulement (RLS).
        </p>
        {docs.map((d) => (
          <div key={d.id} className="text-sm flex justify-between gap-2 border-b py-2">
            <span>
              {d.nom}{" "}
              <span className="text-xs text-slate-400">
                ({d.visibility} · {d.doc_type})
              </span>
            </span>
            {d.url && (
              <a href={d.url} target="_blank" rel="noreferrer" className="text-blue-600 text-xs">
                Ouvrir
              </a>
            )}
          </div>
        ))}
        <form onSubmit={addDoc} className="space-y-2 pt-2">
          <input
            required
            placeholder="Nom du document"
            value={docForm.nom}
            onChange={(e) => setDocForm({ ...docForm, nom: e.target.value })}
            className="w-full px-3 py-2 rounded-xl border text-sm"
          />
          <input
            placeholder="URL (lien public ou storage)"
            value={docForm.url}
            onChange={(e) => setDocForm({ ...docForm, url: e.target.value })}
            className="w-full px-3 py-2 rounded-xl border text-sm"
          />
          <div className="flex gap-2">
            <select
              value={docForm.visibility}
              onChange={(e) => setDocForm({ ...docForm, visibility: e.target.value })}
              className="text-sm border rounded-lg px-2"
            >
              <option value="PUBLIC">PUBLIC</option>
              <option value="PRIVATE">PRIVATE</option>
            </select>
            <button type="submit" className="text-sm px-3 py-2 rounded-xl bg-blue-600 text-white">
              Ajouter
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
