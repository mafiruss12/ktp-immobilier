import { listCollection } from "@/lib/firebase/db";

export const dynamic = "force-dynamic";

export default async function AgentsPage() {
  const profiles = await listCollection("profiles", 200);
  const agents = profiles.filter((p) => String(p.role) === "AGENT");

  return (
    <div>
      <h1 className="text-2xl font-bold text-slate-900 mb-2">Agents KTP</h1>
      <p className="text-slate-500 text-sm mb-6">Profils migrés depuis vos données terrain</p>
      {agents.length === 0 ? (
        <p className="text-slate-500">Aucun agent.</p>
      ) : (
        <div className="rounded-2xl border bg-white overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-left text-slate-500">
              <tr>
                <th className="p-3">Nom</th>
                <th className="p-3">Email</th>
                <th className="p-3">Code</th>
                <th className="p-3">Téléphone</th>
                <th className="p-3">Actif</th>
              </tr>
            </thead>
            <tbody>
              {agents.map((a) => (
                <tr key={String(a.id)} className="border-t">
                  <td className="p-3 font-medium">{String(a.full_name || "—")}</td>
                  <td className="p-3">{String(a.email || "—")}</td>
                  <td className="p-3">{String(a.agent_code || "—")}</td>
                  <td className="p-3">{String(a.phone || "—")}</td>
                  <td className="p-3">{a.is_active === false ? "Non" : "Oui"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
