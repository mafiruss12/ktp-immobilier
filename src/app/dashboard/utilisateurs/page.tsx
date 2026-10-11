import { listCollection } from "@/lib/firebase/db";

export const dynamic = "force-dynamic";

export default async function UtilisateursPage() {
  const users = await listCollection("profiles", 200);

  return (
    <div>
      <h1 className="text-2xl font-bold text-slate-900 mb-2">Utilisateurs</h1>
      <p className="text-slate-500 text-sm mb-6">{users.length} compte(s)</p>
      <div className="rounded-2xl border bg-white overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-left text-slate-500">
            <tr>
              <th className="p-3">Nom</th>
              <th className="p-3">Email</th>
              <th className="p-3">Rôle</th>
              <th className="p-3">Actif</th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={String(u.id)} className="border-t">
                <td className="p-3 font-medium">{String(u.full_name || "—")}</td>
                <td className="p-3">{String(u.email || "—")}</td>
                <td className="p-3">{String(u.role || "—")}</td>
                <td className="p-3">{u.is_active === false ? "Non" : "Oui"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
