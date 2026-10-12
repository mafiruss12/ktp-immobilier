import { listBiens } from "@/lib/firebase/db";
import { MapInteractive } from "@/components/dashboard/map-interactive";
import { MapPin } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function CartePage() {
  const biens = await listBiens();
  const points = biens
    .filter((b) => typeof b.latitude === "number" && typeof b.longitude === "number")
    .map((b) => ({
      id: String(b.id),
      titre: b.titre as string | undefined,
      adresse: b.adresse as string | undefined,
      latitude: Number(b.latitude),
      longitude: Number(b.longitude),
    }));

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
          <MapPin className="w-6 h-6 text-blue-600" /> Carte interactive
        </h1>
        <p className="text-slate-500 text-sm mt-1">
          {points.length} bien(s) géolocalisé(s) · marqueurs cliquables · tracé de tournée
        </p>
      </div>
      <MapInteractive points={points} />
    </div>
  );
}
