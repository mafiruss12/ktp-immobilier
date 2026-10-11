import Link from "next/link";
import { notFound } from "next/navigation";
import { getBien } from "@/lib/firebase/db";
import { DemandeVisiteBtn } from "../demande-visite-btn";

export const dynamic = "force-dynamic";

export default async function AnnonceDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id: rawId } = await params;
  const id = String(rawId || "").trim();
  if (!id) notFound();

  const bien = await getBien(id);
  if (!bien || String(bien.status) !== "PUBLIE") notFound();

  const prix =
    typeof bien.prix === "number"
      ? `${Number(bien.prix).toLocaleString("fr-FR")} FCFA`
      : "—";

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="border-b bg-white">
        <div className="max-w-3xl mx-auto px-4 py-4 flex items-center justify-between">
          <Link href="/annonces" className="text-sm text-blue-600 font-medium">
            ← Annonces
          </Link>
          <Link href="/auth/login" className="text-sm text-slate-600">
            Connexion
          </Link>
        </div>
      </header>
      <main className="max-w-3xl mx-auto px-4 py-8">
        <p className="text-xs uppercase tracking-wide text-slate-500 mb-2">
          {String(bien.type || "")} · {String(bien.transaction || "")}
        </p>
        <h1 className="text-2xl font-bold text-slate-900">{String(bien.titre || "Annonce")}</h1>
        <p className="text-slate-500 mt-1">{String(bien.adresse || "")}</p>
        <p className="text-2xl font-bold text-blue-600 mt-4">{prix}</p>
        {bien.description ? (
          <div className="mt-6 rounded-2xl border bg-white p-5 text-slate-700 whitespace-pre-wrap">
            {String(bien.description)}
          </div>
        ) : null}
        <div className="mt-6">
          <DemandeVisiteBtn bienId={id} />
        </div>
      </main>
    </div>
  );
}
