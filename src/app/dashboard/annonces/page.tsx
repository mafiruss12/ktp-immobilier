import Link from "next/link";
import { listBiens } from "@/lib/firebase/db";
import { AnnoncesValidationClient } from "@/components/dashboard/annonces-validation-client";

export const dynamic = "force-dynamic";

export default async function AnnoncesValidationPage() {
  const biens = await listBiens();
  return (
    <div>
      <div className="flex items-center justify-between gap-3 flex-wrap mb-6">
        <div>
          <p className="text-sm text-slate-500 mb-4 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2">
        Les propriétaires publient directement leurs annonces (sans validation obligatoire). Cet écran reste disponible pour le suivi admin.
      </p>
      <h1 className="text-2xl font-bold text-slate-900">Annonces / Validation</h1>
          <p className="text-slate-500 text-sm">Publier, mettre en brouillon ou archiver</p>
        </div>
        <Link
          href="/dashboard/biens/nouveau"
          className="px-4 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-semibold"
        >
          + Nouveau bien
        </Link>
      </div>
      <AnnoncesValidationClient
        initial={biens.map((b) => ({
          id: String(b.id),
          titre: String(b.titre || "Sans titre"),
          adresse: String(b.adresse || ""),
          status: String(b.status || "BROUILLON"),
          prix: typeof b.prix === "number" ? b.prix : Number(b.prix) || 0,
        }))}
      />
    </div>
  );
}
