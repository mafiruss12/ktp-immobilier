import Link from "next/link";
import { notFound } from "next/navigation";
import { getBien, listCollection } from "@/lib/firebase/db";
import { DemandeVisiteBtn } from "../demande-visite-btn";
import { AdUnit } from "@/components/ads/ad-unit";
import { adsConfig } from "@/lib/ads/config";
import { AnnonceGallery } from "@/components/annonces/annonce-gallery";
import { PublicSiteHeader } from "@/components/public-site-header";

export const dynamic = "force-dynamic";

function money(n: unknown) {
  if (typeof n === "number" && Number.isFinite(n)) {
    return `${n.toLocaleString("fr-FR")} FCFA`;
  }
  const x = Number(n);
  if (Number.isFinite(x) && x > 0) return `${x.toLocaleString("fr-FR")} FCFA`;
  return "Prix sur demande";
}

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

  const tx = String(bien.transaction || "LOCATION").toUpperCase();
  const type = String(bien.type || "MAISON");
  const titre = String(bien.titre || "Bien");
  const adresse = String(bien.adresse || "");
  const desc = String(bien.description || "");
  const pieces = bien.pieces != null ? Number(bien.pieces) : null;
  const chambres = bien.chambres != null ? Number(bien.chambres) : null;
  const sdb = bien.salles_de_bain != null ? Number(bien.salles_de_bain) : null;
  const surface = bien.surface != null ? Number(bien.surface) : null;

  const highlights: { label: string; value: string }[] = [];
  if (pieces) highlights.push({ label: "Pièces", value: String(pieces) });
  if (chambres) highlights.push({ label: "Chambres", value: String(chambres) });
  if (sdb) highlights.push({ label: "Salles d'eau", value: String(sdb) });
  if (surface) highlights.push({ label: "Surface", value: `${surface} m²` });
  highlights.push({
    label: "Transaction",
    value: tx.includes("VEN") ? "Vente" : "Location",
  });
  highlights.push({ label: "Type", value: type });

  return (
    <div className="min-h-screen bg-slate-50 pb-28 sm:pb-8">
      <PublicSiteHeader />

      {/* Breadcrumb */}
      <div className="bg-white border-b border-slate-100">
        <div className="max-w-6xl mx-auto px-4 py-3 flex items-center gap-2 text-sm text-slate-500">
          <Link href="/" className="hover:text-orange-600">
            Accueil
          </Link>
          <span>/</span>
          <Link href="/annonces" className="hover:text-orange-600">
            Annonces
          </Link>
          <span>/</span>
          <span className="text-slate-800 font-medium truncate max-w-[12rem] sm:max-w-none">
            {titre}
          </span>
        </div>
      </div>

      <main className="max-w-6xl mx-auto px-4 py-6 sm:py-10">
        <div className="grid lg:grid-cols-5 gap-8">
          {/* Colonne principale */}
          <div className="lg:col-span-3 space-y-6">
            <AnnonceGallery items={media} title={titre} />

            <div className="rounded-3xl border border-slate-200 bg-white p-5 sm:p-7 shadow-sm">
              <div className="flex flex-wrap gap-2 mb-4">
                <span className="text-[11px] font-bold uppercase tracking-wide px-3 py-1 rounded-full bg-blue-600 text-white">
                  {tx.includes("VEN") ? "À vendre" : "À louer"}
                </span>
                <span className="text-[11px] font-bold uppercase tracking-wide px-3 py-1 rounded-full bg-slate-100 text-slate-700">
                  {type}
                </span>
                {media.length > 0 ? (
                  <span className="text-[11px] font-medium px-3 py-1 rounded-full bg-emerald-50 text-emerald-700">
                    {media.length} média{media.length > 1 ? "s" : ""}
                  </span>
                ) : null}
              </div>

              <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 leading-tight">
                {titre}
              </h1>
              <p className="mt-2 flex items-start gap-2 text-slate-600">
                <span className="mt-0.5 text-orange-500" aria-hidden>
                  📍
                </span>
                <span>{adresse || "Localisation à préciser"}</span>
              </p>

              {highlights.length > 0 ? (
                <div className="mt-6 grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {highlights.map((h) => (
                    <div
                      key={h.label}
                      className="rounded-2xl bg-slate-50 border border-slate-100 px-4 py-3"
                    >
                      <p className="text-[11px] uppercase tracking-wide text-slate-400 font-semibold">
                        {h.label}
                      </p>
                      <p className="text-slate-900 font-semibold mt-0.5">{h.value}</p>
                    </div>
                  ))}
                </div>
              ) : null}

              <div className="mt-8">
                <h2 className="text-lg font-bold text-slate-900 mb-3">Description</h2>
                <div className="prose prose-slate max-w-none text-slate-700 leading-relaxed whitespace-pre-wrap text-[15px]">
                  {desc || "Description à venir."}
                </div>
              </div>
            </div>

            {adsConfig.adsenseClientId ? (
              <div className="rounded-2xl overflow-hidden">
                <AdUnit slot={adsConfig.slots.annonceDetail} format="auto" />
              </div>
            ) : null}
          </div>

          {/* Sidebar sticky */}
          <aside className="lg:col-span-2">
            <div className="lg:sticky lg:top-24 space-y-4">
              <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-lg shadow-slate-200/60">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Prix
                </p>
                <p className="text-3xl font-bold text-orange-600 mt-1">
                  {money(bien.prix)}
                </p>
                <p className="text-sm text-slate-500 mt-1">
                  {tx.includes("VEN") ? "Prix de vente" : "Loyer mensuel indicatif"}
                </p>

                <div className="mt-6 space-y-3">
                  <DemandeVisiteBtn bienId={id} />
                  <Link
                    href={`/annonces/${id}/visite-ia`}
                    className="flex items-center justify-center gap-2 w-full rounded-2xl border-2 border-orange-200 bg-orange-50 text-orange-800 font-semibold py-3.5 hover:bg-orange-100 transition text-sm"
                  >
                    🤖 Parler à l&apos;assistante KTP
                  </Link>
                  <a
                    href={`https://wa.me/2250502012011?text=${encodeURIComponent(
                      `Bonjour KTP, je suis intéressé(e) par : ${titre} (${id})`
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-center gap-2 w-full rounded-2xl bg-[#25D366] text-white font-semibold py-3.5 hover:bg-[#1ebe57] transition text-sm"
                  >
                    WhatsApp direct
                  </a>
                </div>

                <div className="mt-6 pt-5 border-t border-slate-100 space-y-2 text-sm text-slate-600">
                  <p className="font-medium text-slate-800">Ce que l&apos;assistante peut faire</p>
                  <ul className="space-y-1.5 text-slate-500">
                    <li>• Noter votre nom et WhatsApp</li>
                    <li>• Proposer un créneau de visite</li>
                    <li>• Enregistrer la demande pour l&apos;équipe KTP</li>
                  </ul>
                </div>
              </div>

              <div className="rounded-3xl bg-gradient-to-br from-slate-900 to-slate-800 text-white p-6">
                <p className="text-sm font-semibold">KTP Immobilier</p>
                <p className="text-slate-300 text-sm mt-2 leading-relaxed">
                  Annonces vérifiées partout en Côte d&apos;Ivoire. Visites organisées
                  par notre équipe terrain.
                </p>
                <Link
                  href="/annonces"
                  className="inline-block mt-4 text-sm font-semibold text-orange-300 hover:text-orange-200"
                >
                  Voir d&apos;autres biens →
                </Link>
              </div>
            </div>
          </aside>
        </div>
      </main>

      {/* CTA mobile fixed */}
      <div className="fixed bottom-0 inset-x-0 z-40 lg:hidden border-t border-slate-200 bg-white/95 backdrop-blur-md p-3 safe-area-pb">
        <div className="flex items-center gap-3 max-w-lg mx-auto">
          <div className="min-w-0 flex-1">
            <p className="text-xs text-slate-500 truncate">{titre}</p>
            <p className="font-bold text-orange-600 text-sm">{money(bien.prix)}</p>
          </div>
          <Link
            href={`/annonces/${id}/visite-ia`}
            className="shrink-0 rounded-xl bg-gradient-to-r from-orange-500 to-amber-500 text-white font-semibold px-4 py-3 text-sm shadow-lg shadow-orange-500/25"
          >
            Visite IA
          </Link>
        </div>
      </div>
    </div>
  );
}
