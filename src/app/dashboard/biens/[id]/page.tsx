import Link from "next/link";
import { notFound } from "next/navigation";
import { getBien, listProprietaires } from "@/lib/firebase/db";

export const dynamic = "force-dynamic";

export default async function BienDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const bien = await getBien(id);
  if (!bien) notFound();
  const props = await listProprietaires();
  const prop = props.find((p) => String(p.id) === String(bien.proprietaire_id));

  return (
    <div>
      <Link href="/dashboard/biens" className="text-sm text-blue-600">← Biens</Link>
      <h1 className="text-2xl font-bold text-slate-900 mt-3">{String(bien.titre || "Bien")}</h1>
      <p className="text-slate-500">{String(bien.adresse || "")}</p>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <div className="rounded-xl border bg-white p-4">
          <p className="text-xs text-slate-500">Prix</p>
          <p className="font-bold text-blue-600">
            {typeof bien.prix === "number" ? `${Number(bien.prix).toLocaleString("fr-FR")} FCFA` : "—"}
          </p>
        </div>
        <div className="rounded-xl border bg-white p-4">
          <p className="text-xs text-slate-500">Statut</p>
          <p className="font-semibold">{String(bien.status || "—")}</p>
        </div>
        <div className="rounded-xl border bg-white p-4">
          <p className="text-xs text-slate-500">Type</p>
          <p className="font-semibold">{String(bien.type || "—")} / {String(bien.transaction || "—")}</p>
        </div>
        <div className="rounded-xl border bg-white p-4">
          <p className="text-xs text-slate-500">Propriétaire</p>
          <p className="font-semibold">
            {prop ? `${prop.nom || ""} ${prop.prenoms || ""}`.trim() : String(bien.proprietaire_id || "—")}
          </p>
        </div>
      </div>
      {bien.description ? (
        <div className="mt-4 rounded-xl border bg-white p-4 whitespace-pre-wrap text-slate-700">
          {String(bien.description)}
        </div>
      ) : null}
    </div>
  );
}
