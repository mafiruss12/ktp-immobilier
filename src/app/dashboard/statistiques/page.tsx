import { listBiens, listProprietaires, listCollection } from "@/lib/firebase/db";

export const dynamic = "force-dynamic";

export default async function StatistiquesPage() {
  const [biens, props, profiles] = await Promise.all([
    listBiens(),
    listProprietaires(),
    listCollection("profiles", 200),
  ]);
  const publies = biens.filter((b) => b.status === "PUBLIE").length;
  return (
    <div>
      <h1 className="text-2xl font-bold text-slate-900 mb-6">Statistiques</h1>
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          ["Biens", biens.length],
          ["Publiés", publies],
          ["Propriétaires", props.length],
          ["Utilisateurs", profiles.length],
        ].map(([label, val]) => (
          <div key={String(label)} className="rounded-2xl border bg-white p-5">
            <p className="text-sm text-slate-500">{label}</p>
            <p className="text-3xl font-bold text-slate-900">{val}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
