import { listCollection } from "@/lib/firebase/db";

export const dynamic = "force-dynamic";

export default async function ActivitePage() {
  const rows = await listCollection("journal_activites", 100);
  return (
    <div>
      <h1 className="text-2xl font-bold text-slate-900 mb-4">Historique</h1>
      {rows.length === 0 ? (
        <p className="text-slate-500">Aucune activité.</p>
      ) : (
        <ul className="space-y-2">
          {rows.map((j) => (
            <li key={String(j.id)} className="rounded-xl border bg-white p-4 text-sm">
              <p className="font-medium">{String(j.action || j.type || "Activité")}</p>
              <p className="text-slate-600">{String(j.details || j.description || "")}</p>
              <p className="text-xs text-slate-400 mt-1">{String(j.created_at || "")}</p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
