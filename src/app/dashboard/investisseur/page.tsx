import Link from "next/link";
import { cookies } from "next/headers";
import { listCollection } from "@/lib/firebase/db";
import { FB_UID_COOKIE } from "@/lib/firebase/session";

export const dynamic = "force-dynamic";

export default async function InvestisseurPage() {
  const uid = (await cookies()).get(FB_UID_COOKIE)?.value || "";
  const [projets, txs] = await Promise.all([
    listCollection("projets_invest", 50),
    listCollection("payment_transactions", 100),
  ]);
  const mine = txs.filter((t) => String(t.user_id) === uid);
  const total = mine.reduce((s, t) => s + (Number(t.amount || t.montant) || 0), 0);

  return (
    <div>
      <h1 className="text-2xl font-bold mb-1">Mon espace investisseur</h1>
      <p className="text-slate-500 text-sm mb-6">Projets et apports enregistrés</p>
      <div className="grid sm:grid-cols-2 gap-4 mb-6">
        <div className="rounded-2xl border bg-white p-5">
          <p className="text-sm text-slate-500">Projets visibles</p>
          <p className="text-2xl font-bold">{projets.length}</p>
        </div>
        <div className="rounded-2xl border bg-white p-5">
          <p className="text-sm text-slate-500">Mes apports (FCFA)</p>
          <p className="text-2xl font-bold">{total.toLocaleString("fr-FR")}</p>
        </div>
      </div>
      <Link href="/invest" className="text-blue-600 text-sm font-medium">Voir les projets publics →</Link>
      <ul className="mt-4 space-y-2">
        {mine.map((t) => (
          <li key={String(t.id)} className="rounded-xl border bg-white p-3 text-sm flex justify-between">
            <span>{String(t.label || t.status)}</span>
            <span className="font-semibold">{Number(t.amount || 0).toLocaleString("fr-FR")} F</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
