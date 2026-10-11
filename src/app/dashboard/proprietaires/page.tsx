import { listProprietaires } from "@/lib/firebase/db";

export const dynamic = "force-dynamic";

export default async function ProprietairesPage() {
  const rows = await listProprietaires();

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-900">Propriétaires</h1>
        <p className="text-slate-500 text-sm">Données terrain migrées (Firestore)</p>
      </div>
      {rows.length === 0 ? (
        <p className="text-slate-500">Aucun propriétaire enregistré.</p>
      ) : (
        <div className="rounded-2xl border bg-white overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-left text-slate-500">
              <tr>
                <th className="p-3">Nom</th>
                <th className="p-3">Téléphone</th>
                <th className="p-3">WhatsApp</th>
                <th className="p-3">Adresse</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((p) => (
                <tr key={String(p.id)} className="border-t">
                  <td className="p-3 font-medium text-slate-900">
                    {String(p.nom || "")} {String(p.prenoms || "")}
                  </td>
                  <td className="p-3">{String(p.telephone || "—")}</td>
                  <td className="p-3">{String(p.whatsapp || "—")}</td>
                  <td className="p-3 text-slate-500">{String(p.adresse || "—")}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
