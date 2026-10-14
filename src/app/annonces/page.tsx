import Link from "next/link";
import { listCollection, listPublishedAnnonces } from "@/lib/firebase/db";
import { AdUnit } from "@/components/ads/ad-unit";
import { adsConfig } from "@/lib/ads/config";
import { AnnoncesFilters, type AnnonceCard } from "./annonces-filters";

export const dynamic = "force-dynamic";

export default async function AnnoncesPage() {
  const [biens, photos] = await Promise.all([
    listPublishedAnnonces(),
    listCollection("photos_biens", 300),
  ]);
  const byBien = new Map<string, string>();
  for (const p of photos) {
    const bid = String(p.bien_id || "");
    if (bid && !byBien.has(bid) && p.url) byBien.set(bid, String(p.url));
  }

  const items: AnnonceCard[] = biens.map((b) => ({
    id: String(b.id),
    titre: b.titre ? String(b.titre) : undefined,
    adresse: b.adresse ? String(b.adresse) : undefined,
    prix: typeof b.prix === "number" ? b.prix : undefined,
    cover: byBien.get(String(b.id)) || (b.cover_url as string | undefined) || null,
    ville: b.ville ? String(b.ville) : null,
    quartier: b.quartier ? String(b.quartier) : null,
    village: b.village ? String(b.village) : null,
    pays: b.pays ? String(b.pays) : null,
    type: b.type ? String(b.type) : null,
    transaction: b.transaction ? String(b.transaction) : null,
  }));

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Header aligné home */}
      <header className="border-b border-white/10 bg-slate-950/95 backdrop-blur-xl sticky top-0 z-50">
        <div className="max-w-6xl mx-auto px-4 h-16 flex justify-between items-center">
          <Link href="/" className="flex items-center gap-2.5 hover:opacity-90 transition">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/brand/logo.svg" alt="KTP" className="h-9 w-9 rounded-xl shadow-lg shadow-orange-500/20" />
            <div>
              <span className="font-semibold text-white tracking-tight">KTP Immobilier</span>
              <p className="text-[10px] text-slate-400 hidden sm:block">Annonces · Côte d&apos;Ivoire</p>
            </div>
          </Link>
          <div className="flex items-center gap-2 text-sm">
            <Link href="/" className="text-slate-300 hover:text-white px-2.5 py-1.5 rounded-lg hover:bg-white/5 transition hidden sm:inline">
              Accueil
            </Link>
            <Link href="/auth/login" className="text-white px-3 py-2 rounded-xl border border-white/15 hover:bg-white/10 transition font-medium">
              Connexion
            </Link>
            <Link href="/dashboard" className="text-white px-3 py-2 rounded-xl bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 transition font-medium shadow-md shadow-orange-500/20">
              Espace pro
            </Link>
          </div>
        </div>
      </header>

      {/* Hero bandeau */}
      <div className="relative overflow-hidden bg-gradient-to-br from-slate-950 via-blue-950 to-slate-900 text-white">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-orange-500/25 via-transparent to-transparent" />
        <div className="relative max-w-6xl mx-auto px-4 py-10 sm:py-14">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-orange-300 mb-2">
            Catalogue public
          </p>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight mb-2">
            Annonces en Côte d&apos;Ivoire
          </h1>
          <p className="text-slate-300 text-sm sm:text-base max-w-xl">
            Maisons, terrains et opportunités — filtrez par ville, quartier ou village pour trouver exactement ce que vous cherchez.
          </p>
          <div className="mt-5 flex flex-wrap gap-2 text-xs">
            <span className="px-3 py-1 rounded-full bg-white/10 border border-white/15">
              {items.length} annonce{items.length > 1 ? "s" : ""} publiée{items.length > 1 ? "s" : ""}
            </span>
            <span className="px-3 py-1 rounded-full bg-emerald-500/20 border border-emerald-400/30 text-emerald-200">
              Vérifiées
            </span>
          </div>
        </div>
      </div>

      <main className="max-w-6xl mx-auto px-4 py-8">
        <AdUnit slot={adsConfig.slots.annoncesBanner} className="mb-6" format="horizontal" />

        {items.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-slate-200 bg-white p-12 text-center">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-2xl">
              🏠
            </div>
            <p className="text-slate-700 font-medium">Aucune annonce publiée pour le moment.</p>
            <p className="text-sm text-slate-500 mt-1">Revenez bientôt ou créez un compte pour publier.</p>
            <Link
              href="/auth/register"
              className="inline-flex mt-6 px-5 py-2.5 rounded-xl bg-gradient-to-r from-orange-500 to-amber-500 text-white text-sm font-semibold shadow-md"
            >
              Publier un bien
            </Link>
            <AdUnit slot={adsConfig.slots.sidebar} className="mt-8" format="rectangle" />
          </div>
        ) : (
          <>
            <AnnoncesFilters items={items} />
            <AdUnit slot={adsConfig.slots.sidebar} className="mt-10" format="rectangle" />
          </>
        )}
      </main>
    </div>
  );
}
