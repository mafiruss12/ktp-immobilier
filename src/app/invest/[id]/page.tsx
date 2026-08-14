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
    <div className="min-h-screen bg-slate-50">
      <header className="bg-white border-b sticky top-0 z-40">
        <div className="max-w-3xl mx-auto px-4 h-14 flex items-center justify-between">
          <Link href="/invest" className="text-sm text-blue-700 font-medium">
            ← KTP Invest
          </Link>
          <span className="text-xs font-semibold px-2 py-1 rounded-full bg-amber-50 text-amber-800">
            Mode {mode}
          </span>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 py-6 space-y-6">
        <div className="rounded-2xl overflow-hidden bg-slate-200 aspect-video">
          {projet.cover_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={projet.cover_url} alt="" className="w-full h-full object-cover" />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-slate-400">Projet KTP</div>
          )}
        </div>

        <div className="bg-white rounded-2xl border p-5 space-y-3">
          <div className="flex flex-wrap gap-2 text-xs">
            <span className="px-2 py-1 rounded-lg bg-emerald-50 text-emerald-700">{projet.status}</span>
            {projet.localisation_zone && (
              <span className="px-2 py-1 rounded-lg bg-slate-100 text-slate-600">
                {projet.localisation_zone}
              </span>
            )}
          </div>
          <h1 className="text-2xl font-bold text-slate-900">{projet.titre}</h1>
          {projet.promoteur_nom && (
            <p className="text-sm text-slate-500">Porteur : {projet.promoteur_nom}</p>
          )}
          {typeof projet.confidence_score === "number" && projet.confidence_score > 0 && (
            <p className="text-sm text-emerald-700">Score de confiance (manuel) : {projet.confidence_score}/100</p>
          )}
          {projet.return_note && (
            <p className="text-xs text-slate-500">Retour (indicatif, non garanti) : {projet.return_note}</p>
          )}
          <p className="text-xl font-semibold text-orange-600">
            {formatFCFA(cible)}{" "}
            <span className="text-xs font-normal text-slate-400">(montant indicatif)</span>
          </p>
          <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
            <div className="h-full bg-orange-500" style={{ width: `${pct}%` }} />
          </div>
          <p className="text-xs text-slate-400">{pct}% — engagements tracés (pas un paiement)</p>
          {projet.description && (
            <p className="text-sm text-slate-600 whitespace-pre-wrap">{projet.description}</p>
          )}
          {projet.usage_fonds && (
            <div>
              <h2 className="text-sm font-semibold">Usage des fonds</h2>
              <p className="text-sm text-slate-600 whitespace-pre-wrap">{projet.usage_fonds}</p>
            </div>
          )}
          <div className="text-xs text-amber-900 bg-amber-50 border border-amber-200 rounded-xl p-3">
            {projet.disclaimer || DEFAULT_DISCLAIMER}
          </div>
        </div>

        {(risks || []).length > 0 && (
          <div className="bg-white rounded-2xl border p-5 space-y-3">
            <h2 className="font-semibold text-slate-900">Risques</h2>
            <ul className="space-y-2">
              {(risks || []).map((r, i) => (
                <li key={i} className="text-sm border-b border-slate-100 pb-2">
                  <span className="font-medium text-slate-800">
                    {RISK_LABELS[r.category] || r.category}
                  </span>
                  <span className="text-[10px] ml-2 text-slate-400">{r.severity}</span>
                  <p className="text-slate-600 mt-0.5">{r.description}</p>
                </li>
              ))}
            </ul>
            <Link href="/investissement-risques" className="text-xs text-blue-600 hover:underline">
              En savoir plus sur les risques →
            </Link>
          </div>
        )}

        {(docs || []).length > 0 && (
          <div className="bg-white rounded-2xl border p-5 space-y-2">
            <h2 className="font-semibold">Documents publics</h2>
            {(docs || []).map((d) => (
              <div key={d.id} className="text-sm flex justify-between">
                <span>
                  {d.nom}{" "}
                  <span className="text-xs text-slate-400">{d.doc_type}</span>
                </span>
                {d.url ? (
                  <a href={d.url} className="text-blue-600 text-xs" target="_blank" rel="noreferrer">
                    Voir
                  </a>
                ) : (
                  <span className="text-xs text-slate-400">—</span>
                )}
              </div>
            ))}
          </div>
        )}

        {projet.status === "OUVERT" && (
          <div className="bg-white rounded-2xl border p-5 space-y-4">
            {mode === "AUTHORIZED" && (
              <div>
                <h2 className="font-semibold text-slate-900 mb-1">Investir (paiement)</h2>
                <p className="text-xs text-slate-500 mb-2">
                  Paiement réel via CinetPay (Mobile Money / carte). Capital non garanti.
                </p>
                <Link
                  href={`/invest/${projet.id}/payer`}
                  className="inline-flex w-full items-center justify-center py-3 rounded-xl bg-orange-500 text-white font-semibold hover:bg-orange-600"
                >
                  Investir maintenant
                </Link>
              </div>
            )}
            <div>
              <h2 className="font-semibold text-slate-900 mb-1">Manifeste mon intérêt</h2>
              <p className="text-xs text-slate-500 mb-3">
                Sans paiement — mode {mode}.
              </p>
              <InteretForm projetId={projet.id} />
            </div>
          </div>
        )}

        {(rapports || []).length > 0 && (
          <div className="space-y-3">
            <h2 className="font-semibold">Suivi</h2>
            {(rapports || []).map((r) => (
              <div key={r.id} className="bg-white rounded-2xl border p-4">
                <h3 className="font-medium">{r.titre}</h3>
                {r.corps && <p className="text-sm text-slate-600 mt-1 whitespace-pre-wrap">{r.corps}</p>}
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
