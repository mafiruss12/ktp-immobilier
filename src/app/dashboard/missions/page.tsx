import { listCollection } from "@/lib/firebase/db";

export const dynamic = "force-dynamic";

export default async function MissionsPage() {
  const rows = await listCollection("missions_verification", 100);
  return (
    <div>
      <h1 className="text-2xl font-bold text-slate-900 mb-2">Missions terrain</h1>
      <p className="text-slate-500 text-sm mb-4">
        Les biens et propriétaires terrain sont dans Biens / Propriétaires.
      </p>
      {rows.length === 0 ? (
        <p className="text-slate-500">
          Aucune mission de vérification en base (table vide à la migration). Utilisez Biens et Propriétaires pour les données terrain déjà saisies.
        </p>
      ) : (
        <ul className="space-y-2">
          {rows.map((m) => (
            <li key={String(m.id)} className="rounded-xl border bg-white p-4 text-sm">
              {JSON.stringify(m)}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
