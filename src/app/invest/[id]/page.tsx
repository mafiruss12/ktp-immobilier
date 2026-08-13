import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { InteretForm } from "./interet-form";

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
  const { data: projet } = await supabase
    .from("projets_invest")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (!projet || !["OUVERT", "COMPLET", "EN_COURS", "CLOTURE"].includes(projet.status)) {
    notFound();
  }

  const { data: rapports } = await supabase
    .from("rapports_projet")
    .select("id, titre, corps, photo_url, created_at")
    .eq("projet_id", id)
    .order("created_at", { ascending: false });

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
          <span className="text-sm font-semibold text-slate-800">{projet.status}</span>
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
          <h1 className="text-2xl font-bold text-slate-900">{projet.titre}</h1>
          <p className="text-xl font-semibold text-orange-600">{formatFCFA(cible)}</p>
          {projet.duree_mois ? (
            <p className="text-sm text-slate-500">Durée indicative : {projet.duree_mois} mois</p>
          ) : null}
          <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
            <div className="h-full bg-orange-500" style={{ width: `${pct}%` }} />
          </div>
          <p className="text-xs text-slate-400">{pct}% — engagements tracés (pas un paiement auto)</p>
          {projet.description && (
            <p className="text-sm text-slate-600 whitespace-pre-wrap">{projet.description}</p>
          )}
          {projet.usage_fonds && (
            <div>
              <h2 className="text-sm font-semibold text-slate-800">Usage des fonds</h2>
              <p className="text-sm text-slate-600 whitespace-pre-wrap">{projet.usage_fonds}</p>
            </div>
          )}
          <div className="text-xs text-amber-900 bg-amber-50 border border-amber-200 rounded-xl p-3">
            {projet.risques_texte || projet.disclaimer}
          </div>
        </div>

        {projet.status === "OUVERT" && (
          <div className="bg-white rounded-2xl border p-5">
            <h2 className="font-semibold text-slate-900 mb-3">Manifeste mon intérêt</h2>
            <InteretForm projetId={projet.id} />
          </div>
        )}

        {(rapports || []).length > 0 && (
          <div className="space-y-3">
            <h2 className="font-semibold text-slate-900">Suivi KTP</h2>
            {(rapports || []).map((r) => (
              <div key={r.id} className="bg-white rounded-2xl border p-4">
                <h3 className="font-medium text-slate-900">{r.titre}</h3>
                {r.corps && <p className="text-sm text-slate-600 mt-1 whitespace-pre-wrap">{r.corps}</p>}
                {r.photo_url && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={r.photo_url} alt="" className="mt-2 rounded-xl max-h-48 object-cover" />
                )}
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
