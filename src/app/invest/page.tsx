import Link from "next/link";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

function formatFCFA(n: number) {
  return new Intl.NumberFormat("fr-FR").format(n) + " FCFA";
}

export default async function InvestListPage() {
  const supabase = await createClient();
  const { data: projets, error } = await supabase
    .from("projets_invest")
    .select(
      "id, titre, description, montant_cible, montant_engage, status, cover_url, duree_mois, localisation_zone, confidence_score, return_note"
    )
    .in("status", ["OUVERT", "COMPLET", "EN_COURS", "CLOTURE"])
    .order("published_at", { ascending: false });

  const { data: modeRow } = await supabase
    .from("system_settings")
    .select("value")
    .eq("key", "REGULATORY_MODE")
    .maybeSingle();
  const mode = modeRow?.value || "PRE_LAUNCH";

  const list = projets || [];

  return (
    <div className="min-h-screen bg-slate-950 text-white">
      {/* Animated hero */}
      <div className="relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-blue-900 via-slate-900 to-orange-950" />
        <div className="absolute -top-24 -right-24 w-96 h-96 rounded-full bg-orange-500/20 blur-3xl animate-pulse" />
        <div className="absolute -bottom-32 -left-16 w-80 h-80 rounded-full bg-blue-500/20 blur-3xl animate-pulse" style={{ animationDelay: "1s" }} />

        <header className="relative z-20 border-b border-white/10 backdrop-blur-md bg-slate-950/40 sticky top-0">
          <div className="max-w-5xl mx-auto px-4 h-14 flex items-center justify-between">
            <Link href="/" className="flex items-center gap-2 hover:opacity-90 transition">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/brand/logo.svg" alt="KTP" className="w-8 h-8 rounded-lg" />
              <span className="font-semibold tracking-tight">KTP Invest</span>
            </Link>
            <nav className="flex items-center gap-1 sm:gap-3 text-sm">
              <Link href="/annonces" className="px-3 py-1.5 rounded-lg text-white/80 hover:bg-white/10 transition">
                Annonces
              </Link>
              <Link
                href="/auth/login"
                className="px-3 py-1.5 rounded-lg bg-orange-500 hover:bg-orange-600 text-white font-medium transition shadow-lg shadow-orange-500/30"
              >
                Connexion
              </Link>
            </nav>
          </div>
        </header>

        <section className="relative z-10 max-w-5xl mx-auto px-4 pt-12 pb-16 sm:pt-16 sm:pb-20">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-xs text-orange-200 mb-5">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            Module de la plateforme KTP Immobilier · Mode {mode}
          </div>
          <h1 className="text-3xl sm:text-5xl font-bold tracking-tight leading-tight max-w-2xl">
            Co-investir dans des projets{" "}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-orange-400 to-amber-200">
              vérifiés sur le terrain
            </span>
          </h1>
          <p className="mt-4 text-white/70 max-w-xl text-sm sm:text-base leading-relaxed">
            KTP trouve et contrôle les opportunités à Anyama-Ebimpé. Vous explorez les projets,
            manifestez votre intérêt, et suivez l&apos;avancement — en toute transparence sur les risques.
          </p>
          <div className="mt-8 flex flex-col sm:flex-row gap-3">
            <a
              href="#projets"
              className="inline-flex items-center justify-center px-6 py-3.5 rounded-xl bg-orange-500 hover:bg-orange-600 font-semibold transition shadow-xl shadow-orange-500/25"
            >
              Voir les projets
            </a>
            <Link
              href="/investissement-risques"
              className="inline-flex items-center justify-center px-6 py-3.5 rounded-xl border border-white/25 hover:bg-white/10 font-medium transition"
            >
              Lire les risques
            </Link>
            <Link
              href="/dashboard/investisseur"
              className="inline-flex items-center justify-center px-6 py-3.5 rounded-xl border border-white/25 hover:bg-white/10 font-medium transition"
            >
              Mon espace
            </Link>
          </div>

          <div className="mt-10 grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              { k: String(list.length), v: "Projets visibles" },
              { k: "Terrain", v: "Vérification KTP" },
              { k: "0 garantie", v: "Rendement non assuré" },
              { k: mode === "AUTHORIZED" ? "Paiement" : "Intérêt", v: mode === "AUTHORIZED" ? "Via agrégateur" : "Sans débit" },
            ].map((s) => (
              <div
                key={s.v}
                className="rounded-2xl bg-white/5 border border-white/10 px-4 py-3 backdrop-blur-sm"
              >
                <p className="text-lg font-bold text-orange-300">{s.k}</p>
                <p className="text-xs text-white/50">{s.v}</p>
              </div>
            ))}
          </div>
        </section>
      </div>

      <main id="projets" className="relative z-10 max-w-5xl mx-auto px-4 py-12 -mt-4">
        <div className="flex items-end justify-between gap-4 mb-6">
          <div>
            <h2 className="text-xl sm:text-2xl font-bold">Projets ouverts</h2>
            <p className="text-sm text-white/50 mt-1">Cliquez une carte pour le détail, les risques et l&apos;intérêt.</p>
          </div>
          <Link href="/auth/register" className="text-sm text-orange-300 hover:text-orange-200 underline-offset-2 hover:underline">
            Créer un compte
          </Link>
        </div>

        {error && (
          <div className="mb-4 rounded-xl bg-red-500/10 border border-red-500/30 text-red-200 text-sm px-4 py-3">
            Erreur chargement : {error.message}
          </div>
        )}

        {list.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-white/20 bg-white/5 p-12 text-center">
            <p className="text-4xl mb-3">🏗️</p>
            <p className="font-semibold text-white/90">Aucun projet publié pour le moment</p>
            <p className="text-sm text-white/50 mt-2">Revenez bientôt ou connectez-vous côté admin pour publier.</p>
            <Link href="/" className="inline-block mt-6 text-sm text-orange-300 hover:underline">
              Retour accueil KTP
            </Link>
          </div>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2">
            {list.map((p, i) => {
              const cible = Number(p.montant_cible) || 0;
              const engage = Number(p.montant_engage) || 0;
              const pct = cible > 0 ? Math.min(100, Math.round((engage / cible) * 100)) : 0;
              return (
                <Link
                  key={p.id}
                  href={`/invest/${p.id}`}
                  className="group rounded-3xl overflow-hidden border border-white/10 bg-gradient-to-b from-white/10 to-white/5 hover:border-orange-400/50 hover:shadow-2xl hover:shadow-orange-500/10 transition-all duration-300 hover:-translate-y-1"
                  style={{ animationDelay: `${i * 80}ms` }}
                >
                  <div className="aspect-[16/10] bg-slate-800 relative overflow-hidden">
                    {p.cover_url ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={p.cover_url}
                        alt=""
                        className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
                      />
                    ) : (
                      <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-blue-900/80 to-orange-900/60">
                        <span className="text-5xl mb-2">🏡</span>
                        <span className="text-xs text-white/60">KTP Invest</span>
                      </div>
                    )}
                    <span className="absolute top-3 right-3 text-[10px] font-bold px-2.5 py-1 rounded-full bg-emerald-500/90 text-white shadow">
                      {p.status}
                    </span>
                    {p.localisation_zone && (
                      <span className="absolute bottom-3 left-3 text-[11px] px-2.5 py-1 rounded-full bg-black/50 backdrop-blur text-white/90">
                        📍 {p.localisation_zone}
                      </span>
                    )}
                  </div>
                  <div className="p-5">
                    <h3 className="font-semibold text-lg text-white group-hover:text-orange-200 transition line-clamp-2">
                      {p.titre}
                    </h3>
                    <p className="text-sm text-white/55 mt-2 line-clamp-2">{p.description}</p>
                    <p className="text-xl font-bold text-orange-300 mt-4">{formatFCFA(cible)}</p>
                    {p.duree_mois ? (
                      <p className="text-xs text-white/40 mt-0.5">Durée indicative : {p.duree_mois} mois</p>
                    ) : null}
                    {typeof p.confidence_score === "number" && p.confidence_score > 0 && (
                      <p className="text-xs text-emerald-300/90 mt-2">
                        Score confiance (indicatif) : {p.confidence_score}/100
                      </p>
                    )}
                    <div className="mt-4 h-2 rounded-full bg-white/10 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-orange-500 to-amber-400 transition-all duration-700"
                        style={{ width: `${Math.max(pct, 4)}%` }}
                      />
                    </div>
                    <div className="mt-2 flex items-center justify-between text-xs text-white/45">
                      <span>{pct}% engagements tracés</span>
                      <span className="text-orange-300 font-medium group-hover:translate-x-0.5 transition">
                        Voir le détail →
                      </span>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        )}

        <div className="mt-12 rounded-2xl border border-amber-500/30 bg-amber-500/10 px-5 py-4 text-sm text-amber-100/90">
          <strong className="text-amber-200">Avertissement :</strong> aucun rendement n&apos;est garanti.
          Perte partielle ou totale du capital possible. KTP n&apos;est pas un établissement financier.
          {" "}
          <Link href="/investissement-risques" className="underline text-amber-200">
            En savoir plus
          </Link>
        </div>

        <footer className="mt-10 flex flex-wrap gap-4 text-xs text-white/40 pb-8">
          <Link href="/mentions-legales" className="hover:text-white/70">
            Mentions
          </Link>
          <Link href="/conditions" className="hover:text-white/70">
            CGU
          </Link>
          <Link href="/confidentialite" className="hover:text-white/70">
            Confidentialité
          </Link>
          <Link href="/cookies" className="hover:text-white/70">
            Cookies
          </Link>
          <Link href="/" className="hover:text-white/70">
            Accueil KTP
          </Link>
        </footer>
      </main>
    </div>
  );
}
