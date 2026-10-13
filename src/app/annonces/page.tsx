import Link from "next/link";
import { listCollection, listPublishedAnnonces } from "@/lib/firebase/db";
import { AdUnit } from "@/components/ads/ad-unit";
import { adsConfig } from "@/lib/ads/config";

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
        <h1 className="text-2xl font-bold mb-6">Annonces</h1>
        <AdUnit slot={adsConfig.slots.annoncesBanner} className="mb-6" format="horizontal" />

        {biens.length === 0 ? (
          <div>
            <p className="text-slate-500">Aucune annonce publiée pour le moment.</p>
            <AdUnit slot={adsConfig.slots.sidebar} className="mt-6" format="rectangle" />
          </div>
        ) : (
          <>
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {biens.map((b) => {
                const cover = byBien.get(String(b.id)) || (b.cover_url as string | undefined);
                return (
                  <Link
                    key={String(b.id)}
                    href={`/annonces/${b.id}`}
                    className="rounded-2xl border bg-white overflow-hidden hover:shadow-lg transition"
                  >
                    <div className="aspect-[4/3] bg-slate-200 relative">
                      {cover ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={cover} alt="" className="w-full h-full object-cover" />
                      ) : (
                        <div className="absolute inset-0 flex items-center justify-center text-slate-400 text-sm">
                          Sans photo
                        </div>
                      )}
                    </div>
                    <div className="p-4">
                      <h2 className="font-semibold line-clamp-2">{String(b.titre || "Bien")}</h2>
                      <p className="text-sm text-slate-500 mt-1 line-clamp-1">{String(b.adresse || "")}</p>
                      <p className="text-blue-600 font-bold mt-2">
                        {typeof b.prix === "number"
                          ? `${Number(b.prix).toLocaleString("fr-FR")} FCFA`
                          : "—"}
                      </p>
                    </div>
                  </Link>
                );
              })}
            </div>
            <AdUnit slot={adsConfig.slots.sidebar} className="mt-8" format="rectangle" />
          </>
        )}
      </main>
    </div>
  );
}
