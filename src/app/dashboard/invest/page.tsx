"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { FrequencyPanel } from "@/components/stats/frequency-panel";
import { buildFrequencies } from "@/lib/stats/frequencies";
import {
  DEFAULT_DISCLAIMER,
  REQUIRED_RISK_CATEGORIES,
  RISK_LABELS,
  canOpenProjectForInterest,
  slugify,
} from "@/lib/invest/regulatory";

type Projet = {
  id: string;
  titre: string;
  status: string;
  montant_cible: number;
  montant_engage: number;
  slug: string | null;
  risks_complete: boolean | null;
};

type Interet = {
  id: string;
  nom: string | null;
  telephone: string | null;
  email: string | null;
  montant_souhaite: number | null;
  status: string;
};

const STATUSES = ["BROUILLON", "EN_REVUE", "OUVERT", "COMPLET", "EN_COURS", "CLOTURE", "ANNULE"];

export default function DashboardInvestPage() {
  const [projets, setProjets] = useState<Projet[]>([]);
  const [interets, setInterets] = useState<Interet[]>([]);
  const [mode, setMode] = useState("PRE_LAUNCH");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [ok, setOk] = useState("");
  const [saving, setSaving] = useState(false);
  const [freqProjets, setFreqProjets] = useState<{ total: number; rows: ReturnType<typeof buildFrequencies>["rows"] }>({ total: 0, rows: [] });
  const [freqInterets, setFreqInterets] = useState<{ total: number; rows: ReturnType<typeof buildFrequencies>["rows"] }>({ total: 0, rows: [] });
  const [freqMontants, setFreqMontants] = useState<{ total: number; rows: ReturnType<typeof buildFrequencies>["rows"] }>({ total: 0, rows: [] });
  const [form, setForm] = useState({
    titre: "",
    description: "",
    montant_cible: "",
    duree_mois: "",
    usage_fonds: "",
    localisation_zone: "",
    promoteur_nom: "",
    cover_url: "",
  });

  async function load() {
    setLoading(true);
    const supabase = createClient();
    const { data: settings } = await supabase
      .from("system_settings")
      .select("key, value")
      .eq("key", "REGULATORY_MODE")
      .maybeSingle();
    if (settings?.value) setMode(settings.value);

    const { data: p, error: e1 } = await supabase
      .from("projets_invest")
      .select("id, titre, status, montant_cible, montant_engage, slug, risks_complete")
      .order("created_at", { ascending: false });
    if (e1) setError(e1.message);
    setProjets((p as Projet[]) || []);

    const { data: i } = await supabase
      .from("interets_invest")
      .select("id, nom, telephone, email, montant_souhaite, status")
      .order("created_at", { ascending: false })
      .limit(30);
    setInterets((i as Interet[]) || []);

    const plist = (p as Projet[]) || [];
    const statusOrder = ["BROUILLON", "EN_REVUE", "OUVERT", "COMPLET", "EN_COURS", "CLOTURE", "ANNULE"];
    const statusCounts = statusOrder.map((s) => ({
      key: s,
      label: s,
      count: plist.filter((x) => x.status === s).length,
    }));
    setFreqProjets(buildFrequencies(statusCounts));

    const ilist = (i as Interet[]) || [];
    const intStatuses = ["INTERET", "CONTACTE", "CONFIRME", "REFUSE", "ANNULE"];
    const intCounts = intStatuses.map((s) => ({
      key: s,
      label: s,
      count: ilist.filter((x) => x.status === s).length,
    }));
    setFreqInterets(buildFrequencies(intCounts));

    // Tranches de montant souhaité (absolue / relative / cumulée sur les intérêts avec montant)
    const withAmt = ilist.filter((x) => x.montant_souhaite && Number(x.montant_souhaite) > 0);
    const buckets = [
      { key: "lt_500k", label: "< 500k", min: 0, max: 500000 },
      { key: "500k_2m", label: "500k – 2M", min: 500000, max: 2000000 },
      { key: "2m_10m", label: "2M – 10M", min: 2000000, max: 10000000 },
      { key: "gt_10m", label: "> 10M", min: 10000000, max: Infinity },
    ];
    const bucketCounts = buckets.map((b) => ({
      key: b.key,
      label: b.label,
      count: withAmt.filter((x) => {
        const m = Number(x.montant_souhaite);
        return m >= b.min && m < b.max;
      }).length,
    }));
    setFreqMontants(buildFrequencies(bucketCounts));

    setLoading(false);
  }

  useEffect(() => {
    load();
  }, []);

  async function createProjet(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError("");
    setOk("");
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    const baseSlug = slugify(form.titre) || `projet-${Date.now()}`;
    const { data: created, error: err } = await supabase
      .from("projets_invest")
      .insert({
        titre: form.titre.trim(),
        description: form.description.trim() || null,
        montant_cible: Number(form.montant_cible) || 0,
        duree_mois: form.duree_mois ? Number(form.duree_mois) : null,
        usage_fonds: form.usage_fonds.trim() || null,
        localisation_zone: form.localisation_zone.trim() || null,
        promoteur_nom: form.promoteur_nom.trim() || null,
        cover_url: form.cover_url.trim() || null,
        disclaimer: DEFAULT_DISCLAIMER,
        status: "BROUILLON",
        slug: baseSlug,
        risks_complete: false,
        created_by: user?.id || null,
      })
      .select("id")
      .single();

    if (err || !created) {
      setError(err?.message || "Création impossible");
      setSaving(false);
      return;
    }

    // Seed empty risk rows for all required categories
    const rows = REQUIRED_RISK_CATEGORIES.map((cat) => ({
      projet_id: created.id,
      category: cat,
      description: "À compléter avant publication.",
      severity: "MOYEN",
    }));
    await supabase.from("project_risks").upsert(rows, { onConflict: "projet_id,category" });

    await supabase.from("audit_logs").insert({
      actor_id: user?.id,
      action: "PROJECT_CREATED",
      entity_type: "projets_invest",
      entity_id: created.id,
      new_value: { titre: form.titre, status: "BROUILLON" },
    });

    setOk("Projet créé en BROUILLON. Complétez les risques puis publiez.");
    setSaving(false);
    setForm({
      titre: "",
      description: "",
      montant_cible: "",
      duree_mois: "",
      usage_fonds: "",
      localisation_zone: "",
      promoteur_nom: "",
      cover_url: "",
    });
    await load();
  }

  async function tryPublish(id: string) {
    setError("");
    setOk("");
    const supabase = createClient();
    const { data: risks } = await supabase
      .from("project_risks")
      .select("category, description")
      .eq("projet_id", id);

    const filled = (risks || []).filter(
      (r) => r.description && !String(r.description).includes("À compléter")
    );
    const gate = canOpenProjectForInterest(
      filled.length >= REQUIRED_RISK_CATEGORIES.length,
      filled.length
    );
    if (!gate.ok) {
      setError(gate.reason + " Ouvrez le projet pour compléter chaque risque.");
      return;
    }

    const {
      data: { user },
    } = await supabase.auth.getUser();
    const { data: before } = await supabase
      .from("projets_invest")
      .select("status")
      .eq("id", id)
      .maybeSingle();

    const { error: err } = await supabase
      .from("projets_invest")
      .update({
        status: "OUVERT",
        risks_complete: true,
        published_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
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
      old_value: before,
      new_value: { status: "OUVERT" },
    });

    setOk("Projet publié (OUVERT à l'intérêt). Aucun paiement activé.");
    await load();
  }

  async function setStatus(id: string, status: string) {
    if (status === "OUVERT") {
      await tryPublish(id);
      return;
    }
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    await supabase.from("projets_invest").update({ status }).eq("id", id);
    await supabase.from("audit_logs").insert({
      actor_id: user?.id,
      action: "PROJECT_STATUS",
      entity_type: "projets_invest",
      entity_id: id,
      new_value: { status },
    });
    await load();
  }

  return (
    <div className="max-w-4xl space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">KTP Invest</h1>
        <p className="text-sm text-slate-500 mt-1">
          Mode réglementaire :{" "}
          <span className="font-semibold text-amber-700">{mode}</span>
        </p>
        <div className="flex flex-wrap gap-2 mt-2">
          <button
            type="button"
            onClick={async () => {
              const supabase = createClient();
              const { data: { user } } = await supabase.auth.getUser();
              await supabase.from("system_settings").upsert({ key: "REGULATORY_MODE", value: "AUTHORIZED", updated_at: new Date().toISOString() });
              await supabase.from("system_settings").upsert({ key: "INVEST_PAYMENTS_ENABLED", value: "true", updated_at: new Date().toISOString() });
              await supabase.from("audit_logs").insert({ actor_id: user?.id, action: "REGULATORY_AUTHORIZED", entity_type: "system_settings", entity_id: "REGULATORY_MODE", new_value: { mode: "AUTHORIZED" } });
              setMode("AUTHORIZED");
              setOk("Mode AUTHORIZED + paiements activés (nécessite clés CinetPay Vercel).");
            }}
            className="text-xs px-3 py-1.5 rounded-lg bg-emerald-600 text-white"
          >
            Activer paiements (AUTHORIZED)
          </button>
          <button
            type="button"
            onClick={async () => {
              const supabase = createClient();
              const { data: { user } } = await supabase.auth.getUser();
              await supabase.from("system_settings").upsert({ key: "REGULATORY_MODE", value: "PRE_LAUNCH", updated_at: new Date().toISOString() });
              await supabase.from("system_settings").upsert({ key: "INVEST_PAYMENTS_ENABLED", value: "false", updated_at: new Date().toISOString() });
              await supabase.from("audit_logs").insert({ actor_id: user?.id, action: "REGULATORY_PRE_LAUNCH", entity_type: "system_settings", entity_id: "REGULATORY_MODE", new_value: { mode: "PRE_LAUNCH" } });
              setMode("PRE_LAUNCH");
              setOk("Retour PRE_LAUNCH — paiements coupés.");
            }}
            className="text-xs px-3 py-1.5 rounded-lg bg-slate-700 text-white"
          >
            Couper (PRE_LAUNCH)
          </button>
        </div>
        <div className="flex flex-wrap gap-3 mt-2 text-sm">
          <Link href="/dashboard/invest/kyc" className="text-blue-600 hover:underline">
            KYC à valider
          </Link>
          <Link href="/dashboard/missions" className="text-blue-600 hover:underline">
            Missions terrain
          </Link>
          <Link href="/invest" className="text-blue-600 hover:underline">
            Page publique
          </Link>
          <Link href="/investissement-risques" className="text-blue-600 hover:underline">
            Page risques
          </Link>
          <Link href="/mentions-legales" className="text-blue-600 hover:underline">
            Mentions légales
          </Link>
        </div>
      </div>

      {error && (
        <div className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-xl px-4 py-3">
          {error}
        </div>
      )}
      {ok && (
        <div className="text-sm text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-xl px-4 py-3">
          {ok}
        </div>
      )}

      {!loading && (
        <div className="space-y-4">
          <FrequencyPanel
            title="Fréquences — statuts des projets"
            subtitle="Absolue (nombre) · Relative (% du total projets) · Cumulée (progression dans l'ordre des statuts)"
            total={freqProjets.total}
            rows={freqProjets.rows}
            accent="blue"
          />
          <FrequencyPanel
            title="Fréquences — intérêts investisseurs"
            subtitle="Répartition des statuts d'intérêt reçus"
            total={freqInterets.total}
            rows={freqInterets.rows}
            accent="orange"
          />
          <FrequencyPanel
            title="Fréquences — montants d'intérêt (FCFA)"
            subtitle="Sur les intérêts ayant un montant renseigné"
            total={freqMontants.total}
            rows={freqMontants.rows}
            accent="emerald"
          />
        </div>
      )}

      <form onSubmit={createProjet} className="bg-white border rounded-2xl p-5 space-y-3">
        <h2 className="font-semibold text-slate-900">Nouveau projet (brouillon)</h2>
        <input
          required
          placeholder="Titre *"
          value={form.titre}
          onChange={(e) => setForm({ ...form, titre: e.target.value })}
          className="w-full px-3 py-2.5 rounded-xl border outline-none"
        />
        <textarea
          placeholder="Description"
          rows={3}
          value={form.description}
          onChange={(e) => setForm({ ...form, description: e.target.value })}
          className="w-full px-3 py-2.5 rounded-xl border outline-none"
        />
        <div className="grid sm:grid-cols-2 gap-3">
          <input
            required
            type="number"
            placeholder="Montant cible (indicatif) *"
            value={form.montant_cible}
            onChange={(e) => setForm({ ...form, montant_cible: e.target.value })}
            className="px-3 py-2.5 rounded-xl border outline-none"
          />
          <input
            type="number"
            placeholder="Durée (mois)"
            value={form.duree_mois}
            onChange={(e) => setForm({ ...form, duree_mois: e.target.value })}
            className="px-3 py-2.5 rounded-xl border outline-none"
          />
        </div>
        <input
          placeholder="Zone (ex. Anyama-Ebimpé) — pas d'adresse exacte publique"
          value={form.localisation_zone}
          onChange={(e) => setForm({ ...form, localisation_zone: e.target.value })}
          className="w-full px-3 py-2.5 rounded-xl border outline-none"
        />
        <input
          placeholder="Promoteur / porteur"
          value={form.promoteur_nom}
          onChange={(e) => setForm({ ...form, promoteur_nom: e.target.value })}
          className="w-full px-3 py-2.5 rounded-xl border outline-none"
        />
        <textarea
          placeholder="Usage des fonds"
          rows={2}
          value={form.usage_fonds}
          onChange={(e) => setForm({ ...form, usage_fonds: e.target.value })}
          className="w-full px-3 py-2.5 rounded-xl border outline-none"
        />
        <input
          placeholder="URL couverture (optionnel)"
          value={form.cover_url}
          onChange={(e) => setForm({ ...form, cover_url: e.target.value })}
          className="w-full px-3 py-2.5 rounded-xl border outline-none"
        />
        <p className="text-xs text-slate-500">
          Les {REQUIRED_RISK_CATEGORIES.length} risques obligatoires seront pré-créés. Publication
          OUVERT bloquée tant qu&apos;ils ne sont pas complétés.
        </p>
        <button
          type="submit"
          disabled={saving}
          className="px-4 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-medium disabled:opacity-50"
        >
          {saving ? "Création…" : "Créer le brouillon"}
        </button>
      </form>

      <form
        onSubmit={async (e) => {
          e.preventDefault();
          const fd = new FormData(e.currentTarget);
          const bien_id = String(fd.get("bien_id") || "").trim();
          if (!bien_id) return;
          const res = await fetch("/api/invest/from-bien", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ bien_id }),
          });
          const data = await res.json();
          if (!res.ok) {
            setError(data.error || "Erreur");
            return;
          }
          setOk("Projet créé depuis le bien — complétez les risques.");
          window.location.href = `/dashboard/invest/${data.projet_id}`;
        }}
        className="bg-white border rounded-2xl p-5 space-y-2"
      >
        <h2 className="font-semibold text-slate-900">Créer un projet depuis un bien</h2>
        <input name="bien_id" required placeholder="UUID du bien" className="w-full px-3 py-2.5 rounded-xl border outline-none text-sm" />
        <button type="submit" className="px-4 py-2 rounded-xl bg-orange-500 text-white text-sm">
          Passerelle bien → Invest
        </button>
      </form>


      <div>
        <h2 className="font-semibold mb-3">Projets ({projets.length})</h2>
        {loading ? (
          <p className="text-sm text-slate-500">Chargement…</p>
        ) : (
          <div className="space-y-3">
            {projets.map((p) => (
              <div
                key={p.id}
                className="bg-white border rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3"
              >
                <div>
                  <p className="font-medium">{p.titre}</p>
                  <p className="text-xs text-slate-500">
                    {p.status} · risques {p.risks_complete ? "✓" : "incomplets"} ·{" "}
                    {Number(p.montant_cible).toLocaleString("fr-FR")} FCFA
                  </p>
                  <div className="flex gap-2 mt-1">
                    <Link
                      href={`/dashboard/invest/${p.id}`}
                      className="text-xs text-blue-600 hover:underline"
                    >
                      Éditer risques & docs
                    </Link>
                    {p.status === "OUVERT" && (
                      <Link href={`/invest/${p.id}`} className="text-xs text-orange-600 hover:underline">
                        Voir public
                      </Link>
                    )}
                  </div>
                </div>
                <select
                  value={p.status}
                  onChange={(e) => setStatus(p.id, e.target.value)}
                  className="text-sm px-2 py-1.5 rounded-lg border"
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
        <h2 className="font-semibold mb-3">Intérêts récents</h2>
        <div className="bg-white border rounded-2xl divide-y">
          {interets.length === 0 && (
            <p className="p-4 text-sm text-slate-500">Aucun intérêt.</p>
          )}
          {interets.map((i) => (
            <div key={i.id} className="p-3 text-sm">
              <p className="font-medium">{i.nom || "—"}</p>
              <p className="text-xs text-slate-500">
                {i.telephone || i.email || "—"} ·{" "}
                {i.montant_souhaite
                  ? Number(i.montant_souhaite).toLocaleString("fr-FR") + " FCFA"
                  : "n/c"}
              </p>
            </div>
          ))}
        </div>
      </div>

      <p className="text-xs text-slate-400">
        Catégories de risque obligatoires : {Object.values(RISK_LABELS).join(" · ")}
      </p>
    </div>
  );
}
