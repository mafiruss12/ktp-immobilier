export default function FinancesPage() {
  return (
    <div>
      <h1 className="text-2xl font-bold text-slate-900 mb-2">Module Finances</h1>
      <p className="text-slate-500 mb-8">Loyers, ventes, dépôts, commissions agents</p>
      <div className="grid sm:grid-cols-3 gap-4 mb-8">
        {["Revenus du mois", "Commissions à payer", "Dépenses"].map((label) => (
          <div key={label} className="bg-white rounded-2xl border p-5">
            <p className="text-sm text-slate-500">{label}</p>
            <p className="text-2xl font-bold text-slate-900 mt-1">0 FCFA</p>
          </div>
        ))}
      </div>
      <div className="bg-white rounded-2xl border p-8 text-center text-slate-500">
        Module complet disponible en Phase 5 — structure prête.
      </div>
    </div>
  );
}
