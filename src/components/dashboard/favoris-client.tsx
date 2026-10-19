"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

type Item = {
  bien_id: string;
  titre: string;
  prix: number;
  ville: string;
  status: string;
};

export function FavorisClient({ initial }: { initial: Item[] }) {
  const router = useRouter();
  const [rows, setRows] = useState(initial);
  const [busy, setBusy] = useState<string | null>(null);

  async function remove(bienId: string) {
    setBusy(bienId);
    await fetch(`/api/favorites?bien_id=${encodeURIComponent(bienId)}`, {
      method: "DELETE",
      credentials: "include",
    });
    setRows((r) => r.filter((x) => x.bien_id !== bienId));
    setBusy(null);
    router.refresh();
  }

  if (rows.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-300 p-10 text-center text-slate-500">
        Aucun favori. Ouvrez une annonce et ajoutez-la à vos favoris.
      </div>
    );
  }

  return (
    <ul className="rounded-2xl border border-slate-200 bg-white divide-y">
      {rows.map((r) => (
        <li key={r.bien_id} className="flex items-center gap-3 px-4 py-3">
          <Link href={`/annonces/${r.bien_id}`} className="flex-1 min-w-0 hover:underline">
            <p className="font-medium text-slate-900 truncate">{r.titre}</p>
            <p className="text-xs text-slate-500">
              {r.ville || "Côte d'Ivoire"} · {r.prix.toLocaleString("fr-FR")} FCFA
            </p>
          </Link>
          <button
            type="button"
            disabled={busy === r.bien_id}
            onClick={() => void remove(r.bien_id)}
            className="text-xs text-red-600 font-medium px-2 py-1"
          >
            Retirer
          </button>
        </li>
      ))}
    </ul>
  );
}
