import Link from "next/link";
import { listBiens } from "@/lib/firebase/db";
import { MapPin } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function CartePage() {
  const biens = await listBiens();
  const withGps = biens.filter(
    (b) => typeof b.latitude === "number" && typeof b.longitude === "number"
  );
  const centerLat =
    withGps.length > 0
      ? withGps.reduce((s, b) => s + Number(b.latitude), 0) / withGps.length
      : 5.36;
  const centerLng =
    withGps.length > 0
      ? withGps.reduce((s, b) => s + Number(b.longitude), 0) / withGps.length
      : -3.9;

  const markerQs = withGps
    .slice(0, 12)
    .map((b) => `marker=${b.latitude}%2C${b.longitude}`)
    .join("&");

  const osmEmbed = `https://www.openstreetmap.org/export/embed.html?bbox=${centerLng - 0.15}%2C${centerLat - 0.1}%2C${centerLng + 0.15}%2C${centerLat + 0.1}&layer=mapnik&marker=${centerLat}%2C${centerLng}`;

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
          <MapPin className="w-6 h-6 text-blue-600" /> Carte & positions
        </h1>
        <p className="text-slate-500 text-sm mt-1">
          {withGps.length} bien(s) avec GPS · {biens.length - withGps.length} sans position
        </p>
      </div>

      <div className="rounded-2xl border overflow-hidden bg-white shadow-sm mb-6">
        <iframe
          title="Carte des biens"
          src={osmEmbed}
          className="w-full h-[380px] border-0"
          loading="lazy"
        />
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        {biens.map((b) => {
          const has = typeof b.latitude === "number" && typeof b.longitude === "number";
          return (
            <Link
              key={String(b.id)}
              href={`/dashboard/biens/${b.id}`}
              className="rounded-xl border bg-white p-4 hover:shadow-md transition"
            >
              <div className="flex justify-between gap-2">
                <p className="font-semibold text-slate-900 line-clamp-1">{String(b.titre || "Bien")}</p>
                <span className={`text-[10px] px-2 py-0.5 rounded-full ${has ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-500"}`}>
                  {has ? "GPS" : "Sans GPS"}
                </span>
              </div>
              <p className="text-sm text-slate-500 mt-1">{String(b.adresse || "")}</p>
              {has ? (
                <p className="text-xs text-blue-600 mt-2">
                  {Number(b.latitude).toFixed(5)}, {Number(b.longitude).toFixed(5)}
                </p>
              ) : (
                <p className="text-xs text-slate-400 mt-2">Ajoutez lat/long en modifiant le bien</p>
              )}
            </Link>
          );
        })}
      </div>
      {markerQs ? null : null}
    </div>
  );
}
