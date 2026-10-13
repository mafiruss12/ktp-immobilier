import Link from "next/link";
import { notFound } from "next/navigation";
import { getBien, listCollection } from "@/lib/firebase/db";
import { DemandeVisiteBtn } from "../demande-visite-btn";
import { AdUnit } from "@/components/ads/ad-unit";
import { adsConfig } from "@/lib/ads/config";

export const dynamic = "force-dynamic";

export default async function AnnonceDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const bien = await getBien(id);
  if (!bien) notFound();
  const photos = (await listCollection("photos_biens", 200)).filter(
    (p) => String(p.bien_id) === id
  );

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="border-b bg-white">
        <div className="max-w-4xl mx-auto px-4 py-4">
          <Link href="/annonces" className="text-sm text-blue-600">← Annonces</Link>
        </div>
      </header>
      <main className="max-w-4xl mx-auto px-4 py-8">
        <h1 className="text-2xl font-bold">{String(bien.titre || "Bien")}</h1>
        <p className="text-slate-500 mt-1">{String(bien.adresse || "")}</p>
        <p className="text-blue-600 font-bold text-xl mt-2">
          {typeof bien.prix === "number" ? `${Number(bien.prix).toLocaleString("fr-FR")} FCFA` : "—"}
        </p>

        {photos.length > 0 ? (
          <div className="mt-6 grid grid-cols-2 sm:grid-cols-3 gap-3">
            {photos.map((p) => (
              <div key={String(p.id)} className="rounded-xl overflow-hidden border aspect-video bg-slate-100">
                {String(p.type) === "video" ? (
                  <video src={String(p.url)} controls className="w-full h-full object-cover" />
                ) : (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={String(p.url)} alt="" className="w-full h-full object-cover" />
                )}
              </div>
            ))}
          </div>
        ) : (
          <div className="mt-6 rounded-xl border border-dashed p-10 text-center text-slate-400 text-sm">
            Aucune photo pour ce bien
          </div>
        )}

        <p className="mt-6 text-slate-700 whitespace-pre-wrap">{String(bien.description || "")}</p>
        <AdUnit slot={adsConfig.slots.annonceDetail} className="mt-8" format="rectangle" />
        <div className="mt-6 max-w-sm">
          <DemandeVisiteBtn bienId={id} />
        </div>
      </main>
    </div>
  );
}
