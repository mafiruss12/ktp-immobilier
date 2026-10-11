import { listVisites } from "@/lib/firebase/db";

export const dynamic = "force-dynamic";

export default async function VisitesPage() {
  const rows = await listVisites();
  return (
    <div>
      <h1 className="text-2xl font-bold text-slate-900 mb-4">Visites</h1>
      {rows.length === 0 ? (
        <p className="text-slate-500">Aucune visite enregistrée (table vide à la migration).</p>
      ) : (
        <ul className="space-y-2">
          {rows.map((v) => (
            <li key={String(v.id)} className="rounded-xl border bg-white p-4 text-sm">
              <p className="font-medium">{String(v.status || "—")}</p>
              <p className="text-slate-500">Bien: {String(v.bien_id || "—")}</p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
