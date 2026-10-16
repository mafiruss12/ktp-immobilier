import Link from "next/link";
import { notFound } from "next/navigation";
import { getBien, listCollection } from "@/lib/firebase/db";
import { DemandeVisiteBtn } from "../demande-visite-btn";
import { AdUnit } from "@/components/ads/ad-unit";
import { adsConfig } from "@/lib/ads/config";
import { AnnonceGallery } from "@/components/annonces/annonce-gallery";
import { PublicSiteHeader } from "@/components/public-site-header";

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
  const media = photos
    .map((p) => ({
      id: String(p.id),
      url: String(p.url || ""),
      type: String(p.type || "image"),
    }))
    .filter((m) => m.url);

  if (media.length === 0 && bien.cover_url) {
    media.push({ id: "cover", url: String(bien.cover_url), type: "image" });
  }
  if (bien.video_url && !media.some((m) => m.type === "video")) {
    media.unshift({ id: "video", url: String(bien.video_url), type: "video" });
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <PublicSiteHeader />
      <header className="border-b bg-white">
        <div className="max-w-4xl mx-auto px-4 py-3">
          <Link href="/annonces" className="text-sm text-blue-600 hover:underline">
            ← Toutes les annonces
          </Link>
        </div>
      </header>
      <main className="max-w-4xl mx-auto px-4 py-8">
        <div className="flex flex-wrap gap-2 mb-3">
          <span className="text-xs font-medium px-2.5 py-1 rounded-full bg-blue-50 text-blue-700">
            {String(bien.transaction || "LOCATION")}
          </span>
          <span className="text-xs font-medium px-2.5 py-1 rounded-full bg-slate-100 text-slate-700">
            {String(bien.type || "MAISON")}
          </span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">
          {String(bien.titre || "Bien")}
        </h1>
        <p className="text-slate-500 mt-1">{String(bien.adresse || "")}</p>
        <p className="text-blue-600 font-bold text-2xl mt-3">
          {typeof bien.prix === "number"
            ? `${Number(bien.prix).toLocaleString("fr-FR")} FCFA`
            : "—"}
        </p>

        <AnnonceGallery items={media} />

        <div className="mt-8 rounded-2xl border bg-white p-5">
          <h2 className="font-semibold text-slate-900 mb-2">Description</h2>
          <p className="text-slate-700 whitespace-pre-wrap leading-relaxed">
            {String(bien.description || "Aucune description.")}
          </p>
        </div>

        <AdUnit slot={adsConfig.slots.annonceDetail} className="mt-8" format="rectangle" />

        <div className="mt-8 max-w-md">
          <DemandeVisiteBtn bienId={id} />
        </div>
      </main>
    </div>
  );
}
