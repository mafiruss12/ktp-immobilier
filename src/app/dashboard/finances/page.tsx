import { listBiens, listCollection } from "@/lib/firebase/db";

export const dynamic = "force-dynamic";

export default async function FinancesPage() {
  const [biens, txs] = await Promise.all([
    listBiens(),
    listCollection("payment_transactions", 100),
  ]);
  const publies = biens.filter((b) => b.status === "PUBLIE");
  const valeurStock = biens.reduce((s, b) => s + (Number(b.prix) || 0), 0);
  const totalTx = txs.reduce((s, t) => s + (Number(t.amount || t.montant) || 0), 0);

  return (
    <div>
      <h1 className="text-2xl font-bold text-slate-900 mb-1">Finances</h1>
      <p className="text-slate-500 text-sm mb-6">Vue synthétique (Firebase)</p>
      <div className="grid sm:grid-cols-3 gap-4 mb-8">
        <div className="rounded-2xl border bg-white p-5">
          <p className="text-sm text-slate-500">Biens en catalogue</p>
          <p className="text-2xl font-bold">{biens.length}</p>
        </div>
        <div className="rounded-2xl border bg-white p-5">
          <p className="text-sm text-slate-500">Publiés</p>
          <p className="text-2xl font-bold">{publies.length}</p>
        </div>
        <div className="rounded-2xl border bg-white p-5">
          <p className="text-sm text-slate-500">Valeur annoncée (somme prix)</p>
          <p className="text-2xl font-bold">{valeurStock.toLocaleString("fr-FR")} F</p>
        </div>
      </div>
      <h2 className="font-semibold mb-3">Transactions enregistrées</h2>
      {txs.length === 0 ? (
        <p className="text-slate-500 text-sm">
          Aucune transaction. Les paiements Invest (CinetPay) pourront alimenter cette liste.
          Total actuel : {totalTx.toLocaleString("fr-FR")} F
        </p>
      ) : (
        <ul className="space-y-2">
          {txs.map((t) => (
            <li key={String(t.id)} className="rounded-xl border bg-white p-3 text-sm flex justify-between">
              <span>{String(t.label || t.status || t.id)}</span>
              <span className="font-semibold">{Number(t.amount || t.montant || 0).toLocaleString("fr-FR")} F</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
