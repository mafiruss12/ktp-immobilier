"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";

type V = {
  id: string;
  bien_id?: string;
  status?: string;
  notes_client?: string;
  date_souhaitee?: string;
  client_name?: string;
  client_phone?: string;
};
type B = { id: string; titre?: string };

const STATUSES = ["DEMANDE", "CONFIRMEE", "EFFECTUEE", "ANNULEE"];

export function VisitesManager({ initial, biens }: { initial: V[]; biens: B[] }) {
  const router = useRouter();
  const [rows, setRows] = useState(initial);
  const [bienId, setBienId] = useState(biens[0]?.id || "");
  const [notes, setNotes] = useState("");
  const [date, setDate] = useState("");
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  async function create(e: FormEvent) {
    e.preventDefault();
    if (!bienId) {
      setErr("Choisissez un bien");
      return;
    }
    setLoading(true);
    setErr("");
    try {
      const res = await fetch("/api/visites", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          bien_id: bienId,
          notes_client: notes,
          date_souhaitee: date || null,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setErr(json.error || "Création impossible");
        setLoading(false);
        return;
      }
      setNotes("");
      setDate("");
      if (json.visite) {
        setRows((r) => [
          {
            id: String(json.visite.id),
            bien_id: json.visite.bien_id as string,
            status: String(json.visite.status || "DEMANDE"),
            notes_client: (json.visite.notes_client as string) || notes,
            date_souhaitee: (json.visite.date_souhaitee as string) || date,
          },
          ...r,
        ]);
      }
      router.refresh();
    } catch {
      setErr("Erreur réseau");
    }
    setLoading(false);
  }

  async function setStatus(id: string, status: string) {
    setBusyId(id);
    setErr("");
    try {
      const res = await fetch("/api/visites", {
        method: "PATCH",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, status }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErr(json.error || "Mise à jour impossible");
        setBusyId(null);
        return;
      }
      setRows((r) => r.map((v) => (v.id === id ? { ...v, status } : v)));
      router.refresh();
    } catch {
      setErr("Erreur réseau");
    }
    setBusyId(null);
  }

  async function remove(id: string) {
    if (!confirm("Supprimer cette visite ?")) return;
    setBusyId(id);
    setErr("");
    try {
      const res = await fetch("/api/visites", {
        method: "DELETE",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErr(json.error || "Suppression impossible");
        setBusyId(null);
        return;
      }
      setRows((r) => r.filter((v) => v.id !== id));
      router.refresh();
    } catch {
      setErr("Erreur réseau");
    }
    setBusyId(null);
  }

  const titre = (id?: string) => biens.find((b) => b.id === id)?.titre || id || "—";

  return (
    <div className="space-y-6">
      <form onSubmit={create} className="rounded-2xl border bg-white p-4 grid sm:grid-cols-2 gap-3 shadow-sm">
        <h2 className="sm:col-span-2 font-semibold">Nouvelle demande de visite</h2>
        {err ? <p className="sm:col-span-2 text-sm text-red-600 bg-red-50 p-2 rounded-lg">{err}</p> : null}
        <select
          className="border rounded-xl px-3 py-2"
          value={bienId}
          onChange={(e) => setBienId(e.target.value)}
          required
        >
          <option value="">— Choisir un bien —</option>
          {biens.map((b) => (
            <option key={b.id} value={b.id}>
              {b.titre || b.id}
            </option>
          ))}
        </select>
        <input
          type="datetime-local"
          className="border rounded-xl px-3 py-2"
          value={date}
          onChange={(e) => setDate(e.target.value)}
        />
        <input
          className="border rounded-xl px-3 py-2 sm:col-span-2"
          placeholder="Notes client"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
        />
        <button
          type="submit"
          disabled={loading || !biens.length}
          className="sm:col-span-2 rounded-xl bg-blue-600 text-white py-2.5 text-sm font-semibold disabled:opacity-50"
        >
          {loading ? "Création…" : "+ Créer la visite"}
        </button>
        {!biens.length ? (
          <p className="sm:col-span-2 text-xs text-amber-700">Créez d&apos;abord un bien pour planifier une visite.</p>
        ) : null}
      </form>

      <div className="space-y-3">
        <h2 className="font-semibold text-slate-900">{rows.length} visite(s)</h2>
        {rows.map((v) => (
          <div key={v.id} className="rounded-2xl border bg-white p-4 space-y-2">
            <div className="flex justify-between gap-2 flex-wrap">
              <div>
                <p className="font-medium text-slate-900">{titre(v.bien_id)}</p>
                <p className="text-xs text-slate-500">{v.date_souhaitee || "Date non fixée"}</p>
                {(v.client_name || v.client_phone) ? (
                  <p className="text-sm text-slate-700 mt-1">
                    {v.client_name || "Client"}
                    {v.client_phone ? ` · ${v.client_phone}` : ""}
                  </p>
                ) : null}
                {v.notes_client ? <p className="text-sm text-slate-600 mt-1">{v.notes_client}</p> : null}
              </div>
              <span className="text-xs font-semibold uppercase px-2 py-1 rounded-full bg-slate-100 h-fit">
                {v.status || "DEMANDE"}
              </span>
            </div>
            <div className="flex flex-wrap gap-2 pt-1">
              {STATUSES.map((s) => (
                <button
                  key={s}
                  type="button"
                  disabled={busyId === v.id}
                  onClick={() => setStatus(v.id, s)}
                  className={`text-xs px-2.5 py-1.5 rounded-lg border ${
                    v.status === s ? "bg-blue-600 text-white border-blue-600" : "bg-white text-slate-600"
                  }`}
                >
                  {s}
                </button>
              ))}
              <button
                type="button"
                disabled={busyId === v.id}
                onClick={() => remove(v.id)}
                className="text-xs px-2.5 py-1.5 rounded-lg border border-red-200 text-red-600 ml-auto"
              >
                Supprimer
              </button>
            </div>
          </div>
        ))}
        {rows.length === 0 ? (
          <p className="text-center text-slate-500 text-sm py-6">Aucune visite pour le moment.</p>
        ) : null}
      </div>
    </div>
  );
}
