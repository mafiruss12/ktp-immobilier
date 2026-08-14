import Link from "next/link";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

function formatFCFA(n: number) {
  return new Intl.NumberFormat("fr-FR").format(n) + " FCFA";
}

export default async function InvestListPage() {
  const supabase = await createClient();
  const { data: projets } = await supabase
    .from("projets_invest")
    .select("id, titre, description, montant_cible, montant_engage, status, cover_url, duree_mois")
    .in("status", ["OUVERT", "COMPLET", "EN_COURS", "CLOTURE"])
    .order("published_at", { ascending: false });

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="bg-white border-b sticky top-0 z-40">
        <div className="max-w-5xl mx-auto px-4 h-14 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/brand/logo.svg" alt="KTP" className="w-8 h-8 rounded-lg" />
            <span className="font-semibold text-blue-900">KTP Invest</span>
          </Link>
          <div className="flex gap-3 text-sm">
            <Link href="/annonces" className="text-slate-600 hover:text-blue-700">
              Annonces
            </Link>
            <Link href="/auth/login" className="text-slate-600 hover:text-blue-700">
              Connexion
            </Link>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 py-8">
        <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">KTP Invest</h1>
        <p className="text-slate-600 mt-2 max-w-2xl text-sm sm:text-base">
          Projets immobiliers vérifiés par KTP. Manifestez votre intérêt pour co-investir.
          Aucun rendement n&apos;est garanti. Investir comporte des risques.
        </p>
        <div className="mt-3 text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2">
          KTP Invest fait partie de la plateforme KTP Immobilier. Ce n&apos;est pas un établissement
          financier. Mode PRE_LAUNCH : information et intérêts uniquement — aucun paiement
          d&apos;investissement.
        </div>
        <div className="mt-2 flex flex-wrap gap-3 text-xs">
          <a href="/investissement-risques" className="text-blue-600 hover:underline">Risques</a>
          <a href="/mentions-legales" className="text-blue-600 hover:underline">Mentions légales</a>
          <a href="/conditions" className="text-blue-600 hover:underline">CGU</a>
          <a href="/confidentialite" className="text-blue-600 hover:underline">Confidentialité</a>
          <a href="/cookies" className="text-blue-600 hover:underline">Cookies</a>
        </div>

        <div className="mt-8 grid gap-4 sm:grid-cols-2">
          {(projets || []).length === 0 && (
            <div className="sm:col-span-2 bg-white border rounded-2xl p-8 text-center text-slate-500 text-sm">
              Aucun projet ouvert pour le moment. Revenez bientôt.
            </div>
          )}
          {(projets || []).map((p) => {
            const cible = Number(p.montant_cible) || 0;
            const engage = Number(p.montant_engage) || 0;
            const pct = cible > 0 ? Math.min(100, Math.round((engage / cible) * 100)) : 0;
            return (
              <Link
                key={p.id}
                href={`/invest/${p.id}`}
                className="bg-white border rounded-2xl overflow-hidden hover:shadow-md transition"
              >
                <div className="aspect-video bg-slate-100">
                  {p.cover_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={p.cover_url} alt="" className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-4xl text-slate-300">
                      🏗️
                    </div>
                  )}
                </div>
                <div className="p-4">
                  <div className="flex items-start justify-between gap-2">
                    <h2 className="font-semibold text-slate-900 line-clamp-2">{p.titre}</h2>
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 shrink-0">
                      {p.status}
                    </span>
                  </div>
                  <p className="text-sm text-slate-500 mt-1 line-clamp-2">{p.description}</p>
                  <p className="text-sm font-bold text-blue-700 mt-3">{formatFCFA(cible)}</p>
                  {p.duree_mois ? (
                    <p className="text-xs text-slate-400 mt-0.5">Durée indicative : {p.duree_mois} mois</p>
                  ) : null}
                  <div className="mt-3 h-2 rounded-full bg-slate-100 overflow-hidden">
                    <div className="h-full bg-orange-500" style={{ width: `${pct}%` }} />
                  </div>
                  <p className="text-xs text-slate-400 mt-1">{pct}% d&apos;engagements tracés</p>
                </div>
              </Link>
            );
          })}
        </div>
      </main>
    </div>
  );
}
