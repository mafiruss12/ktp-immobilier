import Link from "next/link";
import { cookies } from "next/headers";
import { FB_UID_COOKIE } from "@/lib/firebase/session";
import { listFavorites, listBiens } from "@/lib/firebase/db";
import { FavorisClient } from "@/components/dashboard/favoris-client";

export const dynamic = "force-dynamic";

export default async function FavorisPage() {
  const jar = await cookies();
  const uid = jar.get(FB_UID_COOKIE)?.value || "";
  const favs = uid ? await listFavorites(uid) : [];
  const all = await listBiens();
  const byId = Object.fromEntries(all.map((b) => [String(b.id), b]));
  const items = favs
    .map((f) => {
      const b = byId[String(f.bien_id)];
      if (!b) return null;
      return {
        bien_id: String(f.bien_id),
        titre: String(b.titre || "Annonce"),
        prix: Number(b.prix || 0),
        ville: b.ville ? String(b.ville) : "",
        status: String(b.status || ""),
      };
    })
    .filter(Boolean) as {
    bien_id: string;
    titre: string;
    prix: number;
    ville: string;
    status: string;
  }[];

  return (
    <div>
      <h1 className="text-2xl font-bold text-slate-900 mb-1">Mes favoris</h1>
      <p className="text-sm text-slate-500 mb-6">
        Annonces que vous avez enregistrées — elles ne vous appartiennent pas, vous les suivez.
      </p>
      <FavorisClient initial={items} />
      <Link href="/annonces" className="inline-flex mt-6 text-blue-600 font-semibold text-sm">
        Chercher d&apos;autres annonces →
      </Link>
    </div>
  );
}
