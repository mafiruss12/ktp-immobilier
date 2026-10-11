import Link from "next/link";
import { notFound } from "next/navigation";
import { getDocument } from "@/lib/firebase/db";

export const dynamic = "force-dynamic";

export default async function DashboardInvestDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const p = await getDocument("projets_invest", id);
  if (!p) notFound();
  return (
    <div>
      <Link href="/dashboard/invest" className="text-sm text-blue-600">← Invest</Link>
      <h1 className="text-2xl font-bold mt-2">{String(p.titre || "Projet")}</h1>
      <p className="text-slate-500">{String(p.status || "")}</p>
    </div>
  );
}
