import Link from "next/link";
import { listPublishedAnnonces, seedDemoIfEmpty } from "@/lib/firebase/db";

export default async function AnnoncesPage() {
  await seedDemoIfEmpty();
  const annonces = await listPublishedAnnonces();
  const list = annonces.length ? annonces : await (async () => {
    const { listBiens } = await import("@/lib/firebase/db");
    return (await listBiens()).filter((b) => b.status === "PUBLIE");
  })();

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="border-b bg-white">
        <div className="max-w-6xl mx-auto px-4 py-4 flex items-center justify-between">
          <Link href="/" className="font-bold text-xl text-blue-700">KTP Immobilier</Link>
          <Link href="/auth/login" className="text-sm text-blue-600 font-medium">Connexion</Link>
        </div>
      </header>
      <main className="max-w-6xl mx-auto px-4 py-8">
        <h1 className="text-2xl font-bold text-slate-900 mb-2">Annonces</h1>
        <p className="text-slate-500 text-sm mb-6">Catalogue public — Firebase</p>
        {list.length === 0 ? (
          <p className="text-slate-500">Aucune annonce publiée pour le moment.</p>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {list.map((b) => (
              <Link
                key={String(b.id)}
                href={`/annonces/${b.id}`}
                className="rounded-2xl border bg-white p-4 hover:shadow-md transition"
              >
                <h2 className="font-semibold text-slate-900">{String(b.titre || "Annonce")}</h2>
                <p className="text-sm text-slate-500 mt-1">{String(b.adresse || "")}</p>
                <p className="text-blue-600 font-bold mt-3">
                  {typeof b.prix === "number" ? `${Number(b.prix).toLocaleString("fr-FR")} FCFA` : "—"}
                </p>
              </Link>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
