import Link from "next/link";
import { notFound } from "next/navigation";
import { getBien, listCollection } from "@/lib/firebase/db";
import { DemandeVisiteBtn } from "../demande-visite-btn";
import { AnnonceGallery } from "@/components/annonces/annonce-gallery";
import { PublicSiteHeader } from "@/components/public-site-header";
import { BackButton } from "@/components/ui/back-button";
import { FavoriteButton } from "@/components/annonces/favorite-button";
import { ContactAnnonceButton } from "@/components/annonces/contact-annonce-button";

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
  const isVente = tx.includes("VEN");
  const type = String(bien.type || "MAISON");
  const titre = String(bien.titre || "Bien");
  const adresse = String(bien.adresse || "");
  const desc = String(bien.description || "");
  const pieces = bien.pieces != null ? Number(bien.pieces) : null;
  const chambres = bien.chambres != null ? Number(bien.chambres) : null;
  const sdb = bien.salles_de_bain != null ? Number(bien.salles_de_bain) : null;
  const surface = bien.surface != null ? Number(bien.surface) : null;

  const specs = [
    pieces ? { icon: "🏠", label: "Pièces", value: String(pieces) } : null,
    chambres ? { icon: "🛏", label: "Chambres", value: String(chambres) } : null,
    sdb ? { icon: "🚿", label: "Salles d'eau", value: String(sdb) } : null,
    surface ? { icon: "📐", label: "Surface", value: `${surface} m²` } : null,
    { icon: isVente ? "🏷" : "📅", label: "Offre", value: isVente ? "Vente" : "Location" },
    { icon: "🏘", label: "Type", value: type },
  ].filter(Boolean) as { icon: string; label: string; value: string }[];

  return (
    <div className="min-h-screen bg-[#f4f6f8] pb-32 lg:pb-10">
      <PublicSiteHeader />

      {/* Galerie pleine largeur */}
      <section className="relative bg-slate-900">
        <div className="max-w-6xl mx-auto">
          <div className="px-0 sm:px-4 sm:pt-4">
            <AnnonceGallery items={media} title={titre} hero />
          </div>
        </div>
        {/* Badges flottants sur mobile */}
        <div className="absolute top-14 left-3 sm:left-8 flex flex-wrap gap-2 z-10">
          <span className="text-[11px] font-bold uppercase tracking-wide px-3 py-1.5 rounded-full bg-blue-600 text-white shadow-lg">
            {isVente ? "À vendre" : "À louer"}
          </span>
          <span className="text-[11px] font-bold uppercase tracking-wide px-3 py-1.5 rounded-full bg-white/95 text-slate-800 shadow-lg">
            {type}
          </span>
        </div>
        <div className="absolute top-3 left-3 sm:left-8 z-20">
          <BackButton fallbackHref="/annonces" variant="overlay" label="Retour" />
        </div>
        <div className="absolute top-3 right-3 sm:right-8 z-20 flex flex-wrap gap-2 justify-end pointer-events-none">
          {/* badges already absolute left — keep space */}
        </div>
      </section>

      <main className="max-w-6xl mx-auto px-4 -mt-6 relative z-10">
        <div className="grid lg:grid-cols-3 gap-6">
          {/* Contenu */}
          <div className="lg:col-span-2 space-y-5">
            {/* Carte titre + prix */}
            <div className="rounded-3xl bg-white shadow-xl shadow-slate-200/80 border border-slate-100 p-5 sm:p-7">
              <p className="text-sm text-slate-500 flex items-center gap-1.5">
                <span className="text-orange-500">📍</span>
                {adresse || "Côte d'Ivoire"}
              </p>
              <h1 className="text-2xl sm:text-[1.75rem] font-bold text-slate-900 mt-2 leading-snug">
                {titre}
              </h1>
              <div className="mt-4 flex flex-wrap items-end justify-between gap-3">
                <div>
                  <p className="text-3xl sm:text-4xl font-extrabold text-orange-600 tracking-tight">
                    {money(bien.prix)}
                  </p>
                  <p className="text-xs text-slate-400 mt-1">
                    {isVente ? "Prix de vente" : "Loyer mensuel"}
                  </p>
                </div>
                <div className="hidden sm:block">
                  <div className="flex flex-wrap gap-3 items-center mb-4"><FavoriteButton bienId={String(bien.id)} />
</div>
      <ContactAnnonceButton
                      bienId={id}
                      ownerId={String((bien as { owner_user_id?: string; created_by?: string }).owner_user_id || (bien as { created_by?: string }).created_by || "")}
                      agentId={String((bien as { agent_id?: string }).agent_id || "")}
                      titre={titre}
                    />
                  <DemandeVisiteBtn bienId={id} compact />
                </div>
              </div>

              {/* Specs */}
              <div className="mt-6 grid grid-cols-3 sm:grid-cols-6 gap-2">
                {specs.map((s) => (
                  <div
                    key={s.label}
                    className="rounded-2xl bg-slate-50 border border-slate-100 px-2.5 py-3 text-center"
                  >
                    <p className="text-lg leading-none">{s.icon}</p>
                    <p className="text-[10px] uppercase tracking-wide text-slate-400 font-semibold mt-1.5">
                      {s.label}
                    </p>
                    <p className="text-sm font-bold text-slate-800 mt-0.5 truncate">
                      {s.value}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* Description */}
            <div className="rounded-3xl bg-white shadow-md border border-slate-100 p-5 sm:p-7">
              <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                <span className="w-1 h-5 rounded-full bg-orange-500 inline-block" />
                Description du bien
              </h2>
              <div className="mt-4 text-[15px] leading-relaxed text-slate-700 whitespace-pre-wrap">
                {desc || "Description à venir — contactez l'assistante KTP pour plus de détails."}
              </div>
            </div>

            {/* Pourquoi KTP */}
            <div className="rounded-3xl bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 text-white p-6 sm:p-8">
              <h3 className="font-bold text-lg">Pourquoi passer par KTP ?</h3>
              <ul className="mt-4 space-y-3 text-sm text-slate-300">
                <li className="flex gap-3">
                  <span className="text-orange-400 font-bold">01</span>
                  Assistante IA pour organiser la visite en 2 minutes
                </li>
                <li className="flex gap-3">
                  <span className="text-orange-400 font-bold">02</span>
                  Contact WhatsApp direct avec l&apos;équipe terrain
                </li>
                <li className="flex gap-3">
                  <span className="text-orange-400 font-bold">03</span>
                  Annonces sur toute la Côte d&apos;Ivoire
                </li>
              </ul>
            </div>
          </div>

          {/* Sidebar desktop */}
          <aside className="hidden lg:block">
            <div className="sticky top-24 space-y-4">
              <div className="rounded-3xl bg-white border border-slate-100 shadow-xl p-6">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Intéressé par ce bien ?
                </p>
                <p className="text-2xl font-bold text-orange-600 mt-2">{money(bien.prix)}</p>
                <div className="mt-5 space-y-3">
                  <div className="flex flex-wrap gap-3 items-center mb-4"><FavoriteButton bienId={String(bien.id)} />
</div>
      <ContactAnnonceButton
                      bienId={id}
                      ownerId={String((bien as { owner_user_id?: string; created_by?: string }).owner_user_id || (bien as { created_by?: string }).created_by || "")}
                      agentId={String((bien as { agent_id?: string }).agent_id || "")}
                      titre={titre}
                    />
                  <DemandeVisiteBtn bienId={id} />
                  <Link
                    href={`/annonces/${id}/visite-ia`}
                    className="flex items-center justify-center gap-2 w-full rounded-2xl border-2 border-orange-200 bg-orange-50 text-orange-800 font-semibold py-3.5 hover:bg-orange-100 transition text-sm"
                  >
                    🤖 Assistante KTP
                  </Link>
                  <a
                    href={`https://wa.me/2250502012011?text=${encodeURIComponent(
                      `Bonjour KTP, je suis intéressé(e) par : ${titre} (${id})`
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-center gap-2 w-full rounded-2xl bg-[#25D366] text-white font-semibold py-3.5 hover:bg-[#1ebe57] transition text-sm"
                  >
                    WhatsApp
                  </a>
                </div>
              </div>
            </div>
          </aside>
        </div>
      </main>

      {/* Barre mobile pro */}
      <div className="fixed bottom-0 inset-x-0 z-50 lg:hidden">
        <div className="bg-white/95 backdrop-blur-xl border-t border-slate-200 shadow-[0_-8px_30px_rgba(0,0,0,0.08)] px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
          <div className="flex items-center gap-3 max-w-lg mx-auto">
            <div className="min-w-0 flex-1">
              <p className="text-[11px] text-slate-400 truncate">{adresse}</p>
              <p className="font-bold text-orange-600 text-base leading-tight">
                {money(bien.prix)}
              </p>
            </div>
            <a
              href={`https://wa.me/2250502012011?text=${encodeURIComponent(
                `Bonjour KTP, je suis intéressé(e) par : ${titre}`
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className="shrink-0 rounded-xl bg-[#25D366] text-white font-semibold px-3.5 py-3 text-xs"
            >
              WhatsApp
            </a>
            <Link
              href={`/annonces/${id}/visite-ia`}
              className="shrink-0 rounded-xl bg-gradient-to-r from-orange-500 to-amber-500 text-white font-semibold px-4 py-3 text-xs shadow-lg shadow-orange-500/30"
            >
              Visite IA
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
