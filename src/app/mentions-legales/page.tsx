import Link from "next/link";

export default function MentionsLegalesPage() {
  return (
    <div className="min-h-screen bg-slate-50">
      <header className="bg-white border-b">
        <div className="max-w-3xl mx-auto px-4 h-14 flex items-center gap-4">
          <Link href="/" className="text-sm text-blue-700 font-medium">
            ← Accueil
          </Link>
          <Link href="/invest" className="text-sm text-slate-600">
            KTP Invest
          </Link>
        </div>
      </header>
      <main className="max-w-3xl mx-auto px-4 py-8 space-y-4">
        <h1 className="text-2xl font-bold text-slate-900">Mentions légales</h1>
        <p className="text-sm text-amber-800 bg-amber-50 border border-amber-200 rounded-xl p-3">
          À faire valider par un conseil juridique compétent avant mise en production définitive.
        </p>
        <div className="text-sm text-slate-700 space-y-3 bg-white border rounded-2xl p-5">
          <p>
            <strong>Éditeur :</strong> KTP Immobilier (Kevin Tech Pro) — plateforme de mise en relation
            immobilière et d&apos;information sur des projets (KTP Invest).
          </p>
          <p>
            <strong>Hébergement :</strong> Vercel Inc. — base de données et auth : Supabase.
          </p>
          <p>
            <strong>KTP Invest :</strong> module d&apos;information et de manifestation d&apos;intérêt. En mode
            PRE_LAUNCH, aucune collecte publique de fonds d&apos;investissement n&apos;est opérée via la
            plateforme.
          </p>
          <p>
            <strong>Contact :</strong> via le formulaire de la plateforme / comptes administrateurs
            configurés.
          </p>
        </div>
      </main>
    </div>
  );
}
