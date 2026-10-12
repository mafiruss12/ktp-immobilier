import Link from "next/link";

export default function KycInvestPage() {
  return (
    <div>
      <h1 className="text-2xl font-bold mb-2">KYC Invest</h1>
      <p className="text-slate-500 text-sm mb-4">
        Utilisez le module KYC pour enregistrer les dossiers investisseurs.
      </p>
      <Link href="/dashboard/kyc" className="text-blue-600 text-sm font-medium">Ouvrir KYC →</Link>
    </div>
  );
}
