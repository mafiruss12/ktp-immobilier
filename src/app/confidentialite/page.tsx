import Link from "next/link";

export default function Page() {
  return (
    <div className="min-h-screen bg-slate-50">
      <header className="bg-white border-b">
        <div className="max-w-3xl mx-auto px-4 h-14 flex items-center gap-4">
          <Link href="/" className="text-sm text-blue-700 font-medium">← Accueil</Link>
          <Link href="/invest" className="text-sm text-slate-600">KTP Invest</Link>
        </div>
      </header>
      <main className="max-w-3xl mx-auto px-4 py-8 space-y-4">
        <h1 className="text-2xl font-bold text-slate-900">Politique de confidentialité</h1>
        <p className="text-sm text-amber-800 bg-amber-50 border border-amber-200 rounded-xl p-3">
          Texte modèle à faire valider par un conseil juridique compétent avant usage définitif.
        </p>
        <div className="text-sm text-slate-700 bg-white border rounded-2xl p-5 space-y-3">
          <p>KTP Immobilier (Kevin Tech Pro) opère une plateforme de mise en relation immobilière et un module d&apos;information / investissement participatif (KTP Invest) à Anyama-Ebimpé, Côte d&apos;Ivoire.</p>
          <p>Données collectées : compte, profil, KYC (pièce, selfie), intérêts et éventuels paiements via agrégateur. Finalités : service, sécurité, obligations légales. Contact admin plateforme pour accès/suppression.</p>
          <p>
            Liens : <Link href="/mentions-legales" className="text-blue-600">Mentions</Link>
             · 
            <Link href="/investissement-risques" className="text-blue-600">Risques</Link>
          </p>
        </div>
      </main>
    </div>
  );
}
