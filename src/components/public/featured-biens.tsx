import Link from "next/link";
import { listPublishedAnnonces, listCollection } from "@/lib/firebase/db";

export async function FeaturedBiens() {
  let biens = await listPublishedAnnonces();
  if (!biens.length) {
    const all = await listCollection("biens", 50);
    biens = all.filter((b) => String(b.status) === "PUBLIE");
  }
  biens = biens.slice(0, 6);
  if (!biens.length) return null;

  const photos = await listCollection("photos_biens", 200);

  return (
    <section className="py-14 sm:py-20 bg-white">
      <div className="max-w-6xl mx-auto px-4">
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3 mb-8">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-orange-600 mb-2">
              Sélection
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900">
              Biens à la une
            </h2>
            <p className="text-slate-500 text-sm mt-1">
              Annonces vérifiées récemment publiées
            </p>
          </div>
          <Link
            href="/annonces"
            className="text-sm font-semibold text-orange-600 hover:text-orange-700"
          >
            Voir tout →
          </Link>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {biens.map((b) => {
            const id = String(b.id);
            const media = photos.filter((p) => String(p.bien_id) === id);
            const cover =
              String(b.cover_url || "") ||
              String(media.find((p) => String(p.type || "image") !== "video")?.url || "") ||
              "";
            const prix =
              typeof b.prix === "number" ? b.prix : Number(b.prix) || null;
            return (
              <Link
                key={id}
                href={`/annonces/${id}`}
                className="group rounded-2xl overflow-hidden border border-slate-200 bg-white shadow-sm hover:shadow-xl hover:border-orange-200 transition"
              >
                <div className="aspect-[4/3] bg-slate-100 relative overflow-hidden">
                  {cover ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={cover}
                      alt=""
                      className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-slate-300 text-sm">
                      KTP Immobilier
                    </div>
                  )}
                  <span className="absolute top-3 left-3 text-[11px] font-bold uppercase tracking-wide px-2.5 py-1 rounded-full bg-white/95 text-slate-800 shadow">
                    {String(b.transaction || "LOCATION")}
                  </span>
                </div>
                <div className="p-4">
                  <p className="font-semibold text-slate-900 line-clamp-2 group-hover:text-orange-600 transition">
                    {String(b.titre || "Bien")}
                  </p>
                  <p className="text-xs text-slate-500 mt-1 truncate">
                    {String(b.adresse || "")}
                  </p>
                  <p className="text-lg font-bold text-orange-600 mt-2">
                    {prix != null
                      ? `${prix.toLocaleString("fr-FR")} FCFA`
                      : "Prix sur demande"}
                  </p>
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}
