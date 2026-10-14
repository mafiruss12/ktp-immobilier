"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

type Row = {
  id: string;
  titre: string;
  adresse: string;
  status: string;
  prix: number;
};

const STATUSES = [
  { value: "BROUILLON", label: "Brouillon" },
  { value: "PUBLIE", label: "Publié" },
  { value: "ARCHIVE", label: "Archivé" },
];

export function AnnoncesValidationClient({ initial }: { initial: Row[] }) {
  const router = useRouter();
  const [rows, setRows] = useState(initial);
  const [busy, setBusy] = useState<string | null>(null);
  const [err, setErr] = useState("");
  const [filter, setFilter] = useState("ALL");

  async function setStatus(id: string, status: string) {
    setBusy(id);
    setErr("");
    try {
      const res = await fetch(`/api/biens/${id}`, {
        method: "PATCH",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErr(json.error || "Changement de statut impossible");
        setBusy(null);
        return;
      }
      setRows((prev) => prev.map((r) => (r.id === id ? { ...r, status } : r)));
      router.refresh();
    } catch {
      setErr("Erreur réseau");
    }
    setBusy(null);
  }

  const visible = filter === "ALL" ? rows : rows.filter((r) => r.status === filter);

  return (
    <div className="space-y-4">
      {err ? <p className="text-sm text-red-600 bg-red-50 p-3 rounded-xl">{err}</p> : null}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setFilter("ALL")}
          className={`text-xs px-3 py-1.5 rounded-full border ${filter === "ALL" ? "bg-slate-900 text-white" : ""}`}
        >
          Tous ({rows.length})
        </button>
        {STATUSES.map((s) => (
          <button
            key={s.value}
            type="button"
            onClick={() => setFilter(s.value)}
            className={`text-xs px-3 py-1.5 rounded-full border ${filter === s.value ? "bg-slate-900 text-white" : ""}`}
          >
            {s.label} ({rows.filter((r) => r.status === s.value).length})
          </button>
        ))}
      </div>

      <div className="space-y-3">
        {visible.map((b) => (
          <div key={b.id} className="rounded-2xl border bg-white p-4 space-y-3">
            <div className="flex justify-between gap-3">
              <div>
                <p className="font-semibold text-slate-900">{b.titre}</p>
                <p className="text-sm text-slate-500">{b.adresse || "—"}</p>
                <p className="text-sm text-blue-600 font-medium mt-1">
                  {b.prix ? `${b.prix.toLocaleString("fr-FR")} FCFA` : "—"}
                </p>
              </div>
              <span className="text-[10px] uppercase tracking-wide px-2 py-1 rounded-full bg-slate-100 h-fit">
                {b.status}
              </span>
            </div>
            <div className="flex flex-wrap gap-2">
              {STATUSES.map((s) => (
                <button
                  key={s.value}
                  type="button"
                  disabled={busy === b.id}
                  onClick={() => setStatus(b.id, s.value)}
                  className={`text-xs px-3 py-1.5 rounded-lg border font-medium ${
                    b.status === s.value
                      ? "bg-blue-600 text-white border-blue-600"
                      : "bg-white text-slate-600"
                  }`}
                >
                  {s.label}
                </button>
              ))}
              <Link
                href={`/dashboard/biens/${b.id}`}
                className="text-xs px-3 py-1.5 rounded-lg bg-slate-900 text-white ml-auto"
              >
                Modifier le bien
              </Link>
            </div>
          </div>
        ))}
        {visible.length === 0 ? (
          <p className="text-center text-slate-500 text-sm py-8">Aucune annonce dans ce filtre.</p>
        ) : null}
      </div>
    </div>
  );
}
