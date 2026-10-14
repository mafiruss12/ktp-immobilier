import Link from "next/link";
import { listBiens } from "@/lib/firebase/db";
import { BiensListClient } from "@/components/dashboard/biens-list-client";

export const dynamic = "force-dynamic";

export default async function BiensPage() {
  const biens = await listBiens();

  return (
    <div>
      <div className="flex items-center justify-between mb-6 gap-3 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Biens</h1>
          <p className="text-slate-500 text-sm">Ajouter, modifier ou supprimer vos biens</p>
        </div>
        <Link
          href="/dashboard/biens/nouveau"
          className="px-4 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700 shadow-md"
        >
          + Nouveau bien
        </Link>
      </div>

      <BiensListClient
        initial={biens.map((b) => ({
          id: String(b.id),
          titre: String(b.titre || "Sans titre"),
          adresse: String(b.adresse || ""),
          prix: typeof b.prix === "number" ? b.prix : Number(b.prix) || 0,
          status: String(b.status || ""),
          type: String(b.type || ""),
          transaction: String(b.transaction || ""),
        }))}
      />
    </div>
  );
}
