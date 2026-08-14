import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { InteretForm } from "./interet-form";
import { RISK_LABELS, DEFAULT_DISCLAIMER } from "@/lib/invest/regulatory";

export const dynamic = "force-dynamic";

function formatFCFA(n: number) {
  return new Intl.NumberFormat("fr-FR").format(n) + " FCFA";
}

export default async function InvestDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: projet } = await supabase.from("projets_invest").select("*").eq("id", id).maybeSingle();

  if (!projet || !["OUVERT", "COMPLET", "EN_COURS", "CLOTURE"].includes(projet.status)) {
    notFound();
  }

  const { data: risks } = await supabase
    .from("project_risks")
    .select("category, description, severity")
    .eq("projet_id", id);

  const { data: docs } = await supabase
    .from("project_documents")
    .select("id, nom, url, doc_type")
    .eq("projet_id", id)
    .eq("visibility", "PUBLIC");

  const { data: rapports } = await supabase
    .from("rapports_projet")
    .select("id, titre, corps, photo_url, created_at")
    .eq("projet_id", id)
    .order("created_at", { ascending: false });

  const { data: modeRow } = await supabase
    .from("system_settings")
    .select("value")
    .eq("key", "REGULATORY_MODE")
    .maybeSingle();
  const mode = modeRow?.value || "PRE_LAUNCH";

  const cible = Number(projet.montant_cible) || 0;
  const engage = Number(projet.montant_engage) || 0;
  const pct = cible > 0 ? Math.min(100, Math.round((engage / cible) * 100)) : 0;

  return (
    <div className="min-h-screen bg-slate-950 text-white">
      <div className="absolute inset-0 bg-gradient-to-b from-blue-950 via-slate-950 to-slate-950 pointer-events-none" />

      <header className="relative z-20 border-b border-white/10 backdrop-blur-md bg-slate-950/50 sticky top-0">
        <div className="max-w-3xl mx-auto px-4 h-14 flex items-center justify-between">
          <Link href="/invest" className="text-sm text-orange-300 hover:text-orange-200 font-medium transition">
            ← Tous les projets
          </Link>
          <span className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
            {projet.status} · {mode}
          </span>
        </div>
      </header>

      <main className="relative z-10 max-w-3xl mx-auto px-4 py-6 space-y-6 pb-16">
        <div className="rounded-3xl overflow-hidden border border-white/10 aspect-video bg-slate-800">
          {projet.cover_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={projet.cover_url} alt="" className="w-full h-full object-cover" />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-blue-900 to-orange-900/70">
              <span className="text-6xl">🏡</span>
              <span className="text-sm text-white/60 mt-2">KTP Invest</span>
            </div>
          )}
        </div>

        <div className="rounded-3xl border border-white/10 bg-white/5 backdrop-blur p-6 space-y-4">
          <div className="flex flex-wrap gap-2 text-xs">
            {projet.localisation_zone && (
              <span className="px-2.5 py-1 rounded-full bg-white/10 text-white/80">📍 {projet.localisation_zone}</span>
            )}
            {typeof projet.confidence_score === "number" && projet.confidence_score > 0 && (
              <span className="px-2.5 py-1 rounded-full bg-emerald-500/20 text-emerald-300">
                Score {projet.confidence_score}/100
              </span>
            )}
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold leading-tight">{projet.titre}</h1>
          {projet.promoteur_nom && (
            <p className="text-sm text-white/50">Porteur : {projet.promoteur_nom}</p>
          )}
          <p className="text-2xl font-bold text-orange-300">
            {formatFCFA(cible)}{" "}
            <span className="text-xs font-normal text-white/40">(indicatif)</span>
          </p>
          {projet.duree_mois ? (
            <p className="text-sm text-white/45">Durée indicative : {projet.duree_mois} mois</p>
          ) : null}

          <div className="h-2.5 rounded-full bg-white/10 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-orange-500 to-amber-400"
              style={{ width: `${Math.max(pct, 3)}%` }}
            />
          </div>
          <p className="text-xs text-white/40">{pct}% — engagements tracés (pas un paiement auto)</p>

          {projet.description && (
            <p className="text-sm text-white/70 whitespace-pre-wrap leading-relaxed">{projet.description}</p>
          )}
          {projet.usage_fonds && (
            <div>
              <h2 className="text-sm font-semibold text-white/90">Usage des fonds</h2>
              <p className="text-sm text-white/60 whitespace-pre-wrap mt-1">{projet.usage_fonds}</p>
            </div>
          )}
          {projet.return_note && (
            <p className="text-xs text-white/45">Retour (indicatif, non garanti) : {projet.return_note}</p>
          )}
          <div className="text-xs text-amber-100/90 bg-amber-500/15 border border-amber-500/30 rounded-2xl p-4 leading-relaxed">
            {projet.disclaimer || DEFAULT_DISCLAIMER}
          </div>
        </div>

        {(risks || []).length > 0 && (
          <div className="rounded-3xl border border-white/10 bg-white/5 p-6 space-y-3">
            <h2 className="font-semibold text-lg">Risques du projet</h2>
            <ul className="space-y-3">
              {(risks || []).map((r, i) => (
                <li key={i} className="text-sm border-b border-white/10 pb-3 last:border-0">
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-white/90">{RISK_LABELS[r.category] || r.category}</span>
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-white/10 text-white/50">{r.severity}</span>
                  </div>
                  <p className="text-white/55 mt-1">{r.description}</p>
                </li>
              ))}
            </ul>
            <Link href="/investissement-risques" className="text-xs text-orange-300 hover:underline inline-block">
              Page risques générale →
            </Link>
          </div>
        )}

        {(docs || []).length > 0 && (
          <div className="rounded-3xl border border-white/10 bg-white/5 p-6 space-y-2">
            <h2 className="font-semibold">Documents publics</h2>
            {(docs || []).map((d) => (
              <div key={d.id} className="text-sm flex justify-between items-center py-2 border-b border-white/5">
                <span>
                  {d.nom} <span className="text-xs text-white/40">{d.doc_type}</span>
                </span>
                {d.url ? (
                  <a href={d.url} className="text-orange-300 text-xs hover:underline" target="_blank" rel="noreferrer">
                    Ouvrir
                  </a>
                ) : (
                  <span className="text-xs text-white/30">—</span>
                )}
              </div>
            ))}
          </div>
        )}

        {projet.status === "OUVERT" && (
          <div className="rounded-3xl border border-orange-500/30 bg-gradient-to-b from-orange-500/10 to-white/5 p-6 space-y-5">
            {mode === "AUTHORIZED" && (
              <div>
                <h2 className="font-semibold text-lg mb-1">Investir (paiement)</h2>
                <p className="text-xs text-white/50 mb-3">Via CinetPay si configuré. Capital non garanti.</p>
                <Link
                  href={`/invest/${projet.id}/payer`}
                  className="inline-flex w-full items-center justify-center py-3.5 rounded-xl bg-orange-500 hover:bg-orange-600 text-white font-semibold transition shadow-lg shadow-orange-500/30"
                >
                  Investir maintenant
                </Link>
              </div>
            )}
            <div>
              <h2 className="font-semibold text-lg mb-1">Manifeste mon intérêt</h2>
              <p className="text-xs text-white/50 mb-4">
                Gratuit, sans débit automatique. L&apos;équipe KTP vous recontacte.
              </p>
              <div className="rounded-2xl bg-white text-slate-900 p-4">
                <InteretForm projetId={projet.id} />
              </div>
            </div>
          </div>
        )}

        {(rapports || []).length > 0 && (
          <div className="space-y-3">
            <h2 className="font-semibold text-lg">Suivi KTP</h2>
            {(rapports || []).map((r) => (
              <div key={r.id} className="rounded-2xl border border-white/10 bg-white/5 p-4">
                <h3 className="font-medium">{r.titre}</h3>
                {r.corps && <p className="text-sm text-white/60 mt-1 whitespace-pre-wrap">{r.corps}</p>}
              </div>
            ))}
          </div>
        )}

        <div className="flex flex-wrap gap-3 text-xs text-white/40 pt-4">
          <Link href="/invest" className="hover:text-orange-300">
            ← Catalogue
          </Link>
          <Link href="/auth/register" className="hover:text-orange-300">
            Créer un compte
          </Link>
          <Link href="/dashboard/investisseur" className="hover:text-orange-300">
            Mon espace investisseur
          </Link>
        </div>
      </main>
    </div>
  );
}
