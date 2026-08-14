import Link from "next/link";

export default function Page() {
  return (
    <div className="min-h-screen bg-slate-50">
      <header className="bg-white border-b">
        <div className="max-w-3xl mx-auto px-4 h-14 flex items-center gap-4">
          <Link href="/" className="text-sm text-blue-700 font-medium">
            &larr; Accueil
          </Link>
          <Link href="/invest" className="text-sm text-slate-600">
            KTP Invest
          </Link>
        </div>
      </header>
      <main className="max-w-3xl mx-auto px-4 py-8 space-y-4">
        <h1 className="text-2xl font-bold text-slate-900">Politique de confidentialite</h1>
        <p className="text-sm text-amber-800 bg-amber-50 border border-amber-200 rounded-xl p-3">
          Texte modele a faire valider par un conseil juridique competent avant usage definitif.
        </p>
        <div className="text-sm text-slate-700 bg-white border rounded-2xl p-5 space-y-3">
          <p>
            KTP Immobilier (Kevin Tech Pro) opere une plateforme de mise en relation immobiliere
            et un module d&apos;information / investissement participatif (KTP Invest) a Anyama-Ebimpe,
            Cote d&apos;Ivoire.
          </p>
          <p>Donnees collectees : compte, profil, KYC (piece, selfie), interets et eventuels paiements via agregateur. Finalites : service, securite, obligations legales. Contact admin plateforme pour acces/suppression.</p>
          <p>
            Liens : 
            <Link href="/mentions-legales" className="text-blue-600">
              Mentions
            </Link>
             · 
            <Link href="/investissement-risques" className="text-blue-600">
              Risques
            </Link>
          </p>
        </div>
      </main>
    </div>
  );
}
