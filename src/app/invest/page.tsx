import Link from "next/link";
import { listCollection } from "@/lib/firebase/db";

export const dynamic = "force-dynamic";

export default async function InvestPublicPage() {
  const projets = await listCollection("projets_invest", 50);
  return (
    <div className="min-h-screen bg-slate-50">
      <header className="border-b bg-white">
        <div className="max-w-5xl mx-auto px-4 py-4 flex justify-between">
          <Link href="/" className="font-bold text-blue-700">KTP Immobilier</Link>
          <Link href="/auth/login" className="text-sm text-blue-600">Connexion</Link>
        </div>
      </header>
      <main className="max-w-5xl mx-auto px-4 py-8">
        <h1 className="text-2xl font-bold mb-4">KTP Invest</h1>
        {projets.length === 0 ? (
          <p className="text-slate-500">Aucun projet ouvert pour le moment.</p>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            {projets.map((p) => (
              <Link key={String(p.id)} href={`/invest/${p.id}`} className="rounded-2xl border bg-white p-4">
                <p className="font-semibold">{String(p.titre || p.name || "Projet")}</p>
                <p className="text-sm text-slate-500">{String(p.status || "")}</p>
              </Link>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
