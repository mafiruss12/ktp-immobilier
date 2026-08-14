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
type Tranche = { id: string; label: string; montant: number; status: string; preuve_notes: string | null };
type Inv = { id: string; token: string; uses: number; max_uses: number | null };

export default function EditProjetInvestPage() {
  const params = useParams();
  const id = String(params?.id || "");
  const [titre, setTitre] = useState("");
  const [status, setStatus] = useState("");
  const [score, setScore] = useState(0);
  const [returnType, setReturnType] = useState("INDICATIF");
  const [returnNote, setReturnNote] = useState("");
  const [inviteOnly, setInviteOnly] = useState(false);
  const [risks, setRisks] = useState<Risk[]>([]);
  const [docs, setDocs] = useState<Doc[]>([]);
  const [tranches, setTranches] = useState<Tranche[]>([]);
  const [invites, setInvites] = useState<Inv[]>([]);
  const [error, setError] = useState("");
  const [ok, setOk] = useState("");
  const [docForm, setDocForm] = useState({ nom: "", url: "", doc_type: "INFO", visibility: "PUBLIC" });
  const [trancheLabel, setTrancheLabel] = useState("");
  const [trancheMontant, setTrancheMontant] = useState("");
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
    setScore(Number(p.confidence_score) || 0);
    setReturnType(p.return_type || "INDICATIF");
    setReturnNote(p.return_note || "");
    setInviteOnly(Boolean(p.invite_only));

    const { data: r } = await supabase.from("project_risks").select("*").eq("projet_id", id);
    setRisks((r as Risk[]) || []);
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
    const { data: t } = await supabase
      .from("tranches_deblocage")
      .select("id, label, montant, status, preuve_notes")
      .eq("projet_id", id)
      .order("created_at");
    setTranches((t as Tranche[]) || []);
    const { data: inv } = await supabase
      .from("project_invitations")
      .select("id, token, uses, max_uses")
      .eq("projet_id", id);
    setInvites((inv as Inv[]) || []);
    setLoading(false);
  }

  useEffect(() => {
    if (id) load();
  }, [id]);

  async function saveMeta() {
    const supabase = createClient();
    await supabase
      .from("projets_invest")
      .update({
        confidence_score: score,
        return_type: returnType,
        return_note: returnNote || null,
        invite_only: inviteOnly,
        updated_at: new Date().toISOString(),
      })
      .eq("id", id);
    setOk("Métadonnées enregistrées");
  }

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
        confidence_score: score,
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
    setOk("Publié");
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

  async function addTranche(e: React.FormEvent) {
    e.preventDefault();
    const supabase = createClient();
    const { error: err } = await supabase.from("tranches_deblocage").insert({
      projet_id: id,
      label: trancheLabel.trim(),
      montant: Number(trancheMontant) || 0,
      status: "PLANNED",
    });
    if (err) {
      setError(err.message);
      return;
    }
    setTrancheLabel("");
    setTrancheMontant("");
    await load();
  }

  async function setTrancheStatus(tid: string, st: string) {
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    await supabase
      .from("tranches_deblocage")
      .update({
        status: st,
        validated_by: st === "VALIDATED" || st === "PAID_OFFLINE" ? user?.id : null,
        validated_at: st === "VALIDATED" || st === "PAID_OFFLINE" ? new Date().toISOString() : null,
      })
      .eq("id", tid);
    await supabase.from("audit_logs").insert({
      actor_id: user?.id,
      action: "TRANCHE_" + st,
      entity_type: "tranches_deblocage",
      entity_id: tid,
    });
    if (st === "VALIDATED" || st === "PAID_OFFLINE") {
      const { data: admins } = await supabase.from("profiles").select("id").eq("role", "SUPER_ADMIN");
      for (const a of admins || []) {
        await supabase.from("notifications").insert({
          user_id: a.id,
          title: "Tranche Invest " + st,
          body: `Tranche ${tid.slice(0, 8)}… → ${st}`,
          type: "invest_tranche",
          link: `/dashboard/invest/${id}`,
        });
      }
    }
    await load();
  }

  async function createInvite() {
    const token = Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2);
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    const { error: err } = await supabase.from("project_invitations").insert({
      projet_id: id,
      token,
      max_uses: 10,
      created_by: user?.id,
    });
    if (err) {
      setError(err.message);
      return;
    }
    setOk("Invitation créée");
    await load();
  }

  if (loading) return <p className="text-sm text-slate-500 p-6">Chargement…</p>;

  const origin = typeof window !== "undefined" ? window.location.origin : "https://ktp-immobilier.vercel.app";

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

      <section className="bg-white border rounded-2xl p-5 space-y-3">
        <h2 className="font-semibold">Score & retour (indicatif)</h2>
        <label className="text-xs text-slate-500">Score de confiance (0-100, manuel)</label>
        <input
          type="number"
          min={0}
          max={100}
          value={score}
          onChange={(e) => setScore(Number(e.target.value))}
          className="w-full border rounded-xl px-3 py-2"
        />
        <select value={returnType} onChange={(e) => setReturnType(e.target.value)} className="w-full border rounded-xl px-3 py-2">
          <option value="INDICATIF">Indicatif (non garanti)</option>
          <option value="LOYERS">Partage loyers (indicatif)</option>
          <option value="PLUS_VALUE">Plus-value (indicatif)</option>
          <option value="PRET">Prêt + intérêt (contrat hors app)</option>
        </select>
        <textarea
          value={returnNote}
          onChange={(e) => setReturnNote(e.target.value)}
          placeholder="Note retour — jamais une garantie"
          rows={2}
          className="w-full border rounded-xl px-3 py-2 text-sm"
        />
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={inviteOnly} onChange={(e) => setInviteOnly(e.target.checked)} />
          Projet sur invitation uniquement (cercle restreint)
        </label>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={saveMeta} className="px-3 py-2 rounded-xl bg-slate-900 text-white text-sm">
            Enregistrer
          </button>
          <button
            type="button"
            onClick={async () => {
              const res = await fetch("/api/invest/score", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ projet_id: id }),
              });
              const data = await res.json();
              if (!res.ok) {
                setError(data.error || "Score impossible");
                return;
              }
              setScore(data.score);
              setOk(`Score calculé : ${data.score}/100 (indicatif)`);
            }}
            className="px-3 py-2 rounded-xl bg-violet-600 text-white text-sm"
          >
            Calculer score auto
          </button>
        </div>
      </section>

      <section className="bg-white border rounded-2xl p-5 space-y-4">
        <h2 className="font-semibold">Risques obligatoires ({REQUIRED_RISK_CATEGORIES.length})</h2>
        {risks.map((r) => (
          <div key={r.id} className="border rounded-xl p-3 space-y-2">
            <p className="text-sm font-medium">{RISK_LABELS[r.category] || r.category}</p>
            <textarea
              rows={2}
              value={r.description}
              onChange={(e) =>
                setRisks((prev) => prev.map((x) => (x.id === r.id ? { ...x, description: e.target.value } : x)))
              }
              className="w-full px-3 py-2 rounded-lg border text-sm outline-none"
            />
            <div className="flex gap-2 items-center">
              <select
                value={r.severity}
                onChange={(e) =>
                  setRisks((prev) => prev.map((x) => (x.id === r.id ? { ...x, severity: e.target.value } : x)))
                }
                className="text-sm border rounded-lg px-2 py-1"
              >
                {["FAIBLE", "MOYEN", "ELEVE", "CRITIQUE"].map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
              <button type="button" onClick={() => saveRisk(r)} className="text-sm px-3 py-1 rounded-lg bg-slate-900 text-white">
                Sauver
              </button>
            </div>
          </div>
        ))}
        <button type="button" onClick={publish} className="w-full py-3 rounded-xl bg-orange-500 text-white font-semibold">
          Publier (OUVERT)
        </button>
      </section>

      <section className="bg-white border rounded-2xl p-5 space-y-3">
        <h2 className="font-semibold">Tranches de déblocage (manuel)</h2>
        <p className="text-xs text-slate-500">Pas de virement auto — suivi ops + audit.</p>
        {tranches.map((t) => (
          <div key={t.id} className="border rounded-xl p-3 flex flex-wrap justify-between gap-2 text-sm">
            <div>
              <p className="font-medium">{t.label}</p>
              <p className="text-xs text-slate-500">
                {Number(t.montant).toLocaleString("fr-FR")} FCFA — {t.status}
              </p>
            </div>
            <select
              value={t.status}
              onChange={(e) => setTrancheStatus(t.id, e.target.value)}
              className="text-xs border rounded-lg px-2"
            >
              {["PLANNED", "REQUESTED", "PROOF_SUBMITTED", "VALIDATED", "PAID_OFFLINE", "REJECTED"].map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
        ))}
        <form onSubmit={addTranche} className="flex flex-wrap gap-2">
          <input
            required
            value={trancheLabel}
            onChange={(e) => setTrancheLabel(e.target.value)}
            placeholder="Libellé tranche"
            className="flex-1 border rounded-xl px-3 py-2 text-sm"
          />
          <input
            type="number"
            value={trancheMontant}
            onChange={(e) => setTrancheMontant(e.target.value)}
            placeholder="Montant"
            className="w-32 border rounded-xl px-3 py-2 text-sm"
          />
          <button type="submit" className="px-3 py-2 rounded-xl bg-blue-600 text-white text-sm">
            Ajouter
          </button>
        </form>
      </section>

      <section className="bg-white border rounded-2xl p-5 space-y-3">
        <h2 className="font-semibold">Invitations cercle restreint</h2>
        <button type="button" onClick={createInvite} className="px-3 py-2 rounded-xl bg-blue-600 text-white text-sm">
          Générer un lien d&apos;invitation
        </button>
        {invites.map((i) => (
          <div key={i.id} className="text-xs break-all bg-slate-50 p-2 rounded-lg">
            {origin}/invest/{id}?invite={i.token}
            <span className="text-slate-400"> · uses {i.uses}/{i.max_uses ?? "∞"}</span>
          </div>
        ))}
      </section>

      <section className="bg-white border rounded-2xl p-5 space-y-3">
        <h2 className="font-semibold">Documents</h2>
        {docs.map((d) => (
          <div key={d.id} className="text-sm flex justify-between gap-2 border-b py-2">
            <span>
              {d.nom} <span className="text-xs text-slate-400">({d.visibility})</span>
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
            placeholder="Nom"
            value={docForm.nom}
            onChange={(e) => setDocForm({ ...docForm, nom: e.target.value })}
            className="w-full px-3 py-2 rounded-xl border text-sm"
          />
          <input
            placeholder="URL"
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
