import Link from "next/link";
import { listBiens, seedDemoIfEmpty } from "@/lib/firebase/db";

export default async function BiensPage() {
  await seedDemoIfEmpty();
  const biens = await listBiens();

  return (
    <div>
      <div className="flex items-center justify-between mb-6 gap-3 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Biens</h1>
          <p className="text-slate-500 text-sm">Données Firestore (Firebase)</p>
        </div>
        <Link
          href="/dashboard/biens/nouveau"
          className="px-4 py-2 rounded-xl bg-blue-600 text-white text-sm font-medium hover:bg-blue-700"
        >
          + Nouveau bien
        </Link>
      </div>

      {biens.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 p-10 text-center text-slate-500">
          Aucun bien enregistré.
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {biens.map((b) => (
            <Link
              key={String(b.id)}
              href={`/dashboard/biens/${b.id}`}
              className="rounded-2xl border border-slate-200 bg-white p-4 hover:shadow-md transition"
            >
              <div className="flex items-start justify-between gap-2">
                <h2 className="font-semibold text-slate-900 line-clamp-2">{String(b.titre || "Sans titre")}</h2>
                <span className="text-[10px] uppercase tracking-wide px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                  {String(b.status || "")}
                </span>
              </div>
              <p className="text-sm text-slate-500 mt-2 line-clamp-2">{String(b.adresse || "")}</p>
              <p className="text-blue-600 font-bold mt-3">
                {typeof b.prix === "number" ? `${Number(b.prix).toLocaleString("fr-FR")} FCFA` : "—"}
              </p>
              <p className="text-xs text-slate-400 mt-1">
                {String(b.type || "")} · {String(b.transaction || "")}
              </p>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
