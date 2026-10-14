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
  }));

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="border-b bg-white">
        <div className="max-w-6xl mx-auto px-4 py-4 flex justify-between items-center">
          <Link href="/" className="font-bold text-blue-700">
            KTP Immobilier
          </Link>
          <div className="flex gap-3 text-sm">
            <Link href="/auth/login" className="text-blue-600">
              Connexion
            </Link>
            <Link href="/dashboard" className="text-slate-600">
              Espace pro
            </Link>
          </div>
        </div>
      </header>
      <main className="max-w-6xl mx-auto px-4 py-8">
        <div className="mb-6">
          <h1 className="text-2xl font-bold">Annonces en Côte d&apos;Ivoire</h1>
          <p className="text-sm text-slate-500 mt-1">
            Filtrez par pays, ville, quartier ou village
          </p>
        </div>
        <AdUnit slot={adsConfig.slots.annoncesBanner} className="mb-6" format="horizontal" />

        {items.length === 0 ? (
          <div>
            <p className="text-slate-500">Aucune annonce publiée pour le moment.</p>
            <AdUnit slot={adsConfig.slots.sidebar} className="mt-6" format="rectangle" />
          </div>
        ) : (
          <>
            <AnnoncesFilters items={items} />
            <AdUnit slot={adsConfig.slots.sidebar} className="mt-8" format="rectangle" />
          </>
        )}
      </main>
    </div>
  );
}
