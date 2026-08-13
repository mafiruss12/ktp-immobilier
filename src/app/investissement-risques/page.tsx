import Link from "next/link";

export default function InvestissementRisquesPage() {
  return (
    <div className="min-h-screen bg-slate-50">
      <header className="bg-white border-b">
        <div className="max-w-3xl mx-auto px-4 h-14 flex items-center justify-between">
          <Link href="/invest" className="text-sm text-blue-700 font-medium">
            ← KTP Invest
          </Link>
        </div>
      </header>
      <main className="max-w-3xl mx-auto px-4 py-8 prose prose-slate">
        <h1 className="text-2xl font-bold text-slate-900">Risques liés à l&apos;investissement immobilier</h1>
        <p className="text-sm text-amber-800 bg-amber-50 border border-amber-200 rounded-xl p-3 not-prose">
          Texte informatif à faire valider par un conseil juridique compétent avant toute utilisation
          commerciale définitive. Ne constitue pas un conseil juridique ou financier.
        </p>
        <ul className="text-sm text-slate-700 space-y-2 list-disc pl-5">
          <li>Risque de perte partielle ou totale du capital selon le montage.</li>
          <li>Risque foncier, juridique, de construction et de retard.</li>
          <li>Risque de marché, de commercialisation et de liquidité (revente difficile).</li>
          <li>Risque réglementaire (évolution des règles applicables).</li>
          <li>Aucun rendement n&apos;est garanti par KTP Immobilier / KTP Invest.</li>
        </ul>
        <p className="text-sm text-slate-600 mt-4">
          En mode <strong>PRE_LAUNCH</strong>, la plateforme permet uniquement l&apos;information et la
          manifestation d&apos;intérêt. Aucune collecte de fonds d&apos;investissement n&apos;est activée.
        </p>
        <p className="text-sm mt-6">
          <Link href="/mentions-legales" className="text-blue-600 hover:underline">
            Mentions légales
          </Link>
        </p>
      </main>
    </div>
  );
}
