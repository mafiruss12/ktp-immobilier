import Link from "next/link";
import { listBiens } from "@/lib/firebase/db";

export const dynamic = "force-dynamic";

export default async function AnnoncesValidationPage() {
  const biens = await listBiens();
  return (
    <div>
      <h1 className="text-2xl font-bold text-slate-900 mb-4">Annonces / Validation</h1>
      <div className="space-y-3">
        {biens.map((b) => (
          <Link
            key={String(b.id)}
            href={`/dashboard/biens/${b.id}`}
            className="block rounded-xl border bg-white p-4 hover:shadow-sm"
          >
            <div className="flex justify-between gap-3">
              <div>
                <p className="font-semibold">{String(b.titre || "—")}</p>
                <p className="text-sm text-slate-500">{String(b.adresse || "")}</p>
              </div>
              <span className="text-xs px-2 py-1 rounded-full bg-slate-100 h-fit">{String(b.status || "")}</span>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
