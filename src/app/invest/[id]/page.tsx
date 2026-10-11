import Link from "next/link";
import { notFound } from "next/navigation";
import { getDocument } from "@/lib/firebase/db";

export const dynamic = "force-dynamic";

export default async function InvestDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const p = await getDocument("projets_invest", id);
  if (!p) notFound();
  return (
    <div className="min-h-screen bg-slate-50">
      <main className="max-w-3xl mx-auto px-4 py-8">
        <Link href="/invest" className="text-sm text-blue-600">← Projets</Link>
        <h1 className="text-2xl font-bold mt-3">{String(p.titre || p.name || "Projet")}</h1>
        <p className="text-slate-500 mt-1">{String(p.status || "")}</p>
        <p className="mt-4 text-slate-700 whitespace-pre-wrap">{String(p.description || "")}</p>
      </main>
    </div>
  );
}
