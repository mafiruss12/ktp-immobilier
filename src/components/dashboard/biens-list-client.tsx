"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

type Row = {
  id: string;
  titre: string;
  adresse: string;
  prix: number;
  status: string;
  type: string;
  transaction: string;
};

export function BiensListClient({ initial }: { initial: Row[] }) {
  const router = useRouter();
  const [rows, setRows] = useState(initial);
  const [busy, setBusy] = useState<string | null>(null);
  const [err, setErr] = useState("");

  async function remove(id: string, titre: string) {
    if (!confirm(`Supprimer le bien « ${titre} » ?`)) return;
    setBusy(id);
    setErr("");
    try {
      const res = await fetch(`/api/biens/${id}`, {
        method: "DELETE",
        credentials: "include",
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErr(json.error || "Suppression impossible");
        setBusy(null);
        return;
      }
      setRows((prev) => prev.filter((r) => r.id !== id));
      router.refresh();
    } catch {
      setErr("Erreur réseau");
    }
    setBusy(null);
  }

  if (rows.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-300 p-10 text-center text-slate-500">
        <p className="mb-4">Aucun bien. Créez-en un.</p>
        <Link
          href="/dashboard/biens/nouveau"
          className="inline-flex px-4 py-2 rounded-xl bg-blue-600 text-white text-sm font-medium"
        >
          + Nouveau bien
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {err ? (
        <p className="text-sm text-red-600 bg-red-50 border border-red-100 rounded-xl p-3">{err}</p>
      ) : null}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {rows.map((b) => (
          <div
            key={b.id}
            className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm flex flex-col"
          >
            <div className="flex items-start justify-between gap-2">
              <h2 className="font-semibold text-slate-900 line-clamp-2">{b.titre}</h2>
              <span className="text-[10px] uppercase tracking-wide px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 shrink-0">
                {b.status || "—"}
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-1">
              {[b.transaction, b.type].filter(Boolean).join(" · ")}
            </p>
            <p className="text-sm text-slate-500 mt-2 line-clamp-2">{b.adresse || "—"}</p>
            <p className="text-blue-600 font-bold mt-3">
              {b.prix ? `${b.prix.toLocaleString("fr-FR")} FCFA` : "—"}
            </p>
            <div className="mt-4 flex gap-2">
              <Link
                href={`/dashboard/biens/${b.id}`}
                className="flex-1 text-center py-2 rounded-xl bg-blue-600 text-white text-sm font-medium hover:bg-blue-700"
              >
                Modifier
              </Link>
              <button
                type="button"
                disabled={busy === b.id}
                onClick={() => remove(b.id, b.titre)}
                className="px-3 py-2 rounded-xl border border-red-200 text-red-600 text-sm font-medium hover:bg-red-50 disabled:opacity-50"
              >
                {busy === b.id ? "…" : "Suppr."}
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
