import { listCollection } from "@/lib/firebase/db";
export const dynamic = "force-dynamic";
export default async function InvestPage() {
  const projets = await listCollection("projets_invest", 50);
  return (
    <div>
      <h1 className="text-2xl font-bold mb-4">KTP Invest</h1>
      {projets.length === 0 ? <p className="text-slate-500">Aucun projet.</p> : (
        <ul className="space-y-2">{projets.map(p => (
          <li key={String(p.id)} className="rounded-xl border bg-white p-4">
            <p className="font-medium">{String(p.titre || p.name || p.id)}</p>
            <p className="text-sm text-slate-500">{String(p.status || "")}</p>
          </li>
        ))}</ul>
      )}
    </div>
  );
}
