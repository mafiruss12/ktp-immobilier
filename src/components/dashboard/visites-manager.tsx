"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";

type V = { id: string; bien_id?: string; status?: string; notes_client?: string; date_souhaitee?: string };
type B = { id: string; titre?: string };

export function VisitesManager({ initial, biens }: { initial: V[]; biens: B[] }) {
  const router = useRouter();
  const [rows, setRows] = useState(initial);
  const [bienId, setBienId] = useState(biens[0]?.id || "");
  const [notes, setNotes] = useState("");
  const [date, setDate] = useState("");
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(false);

  async function create(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setErr("");
    const res = await fetch("/api/visites", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ bien_id: bienId, notes_client: notes, date_souhaitee: date || null }),
    });
    const json = await res.json();
    setLoading(false);
    if (!res.ok) {
      setErr(json.error || "Erreur");
      return;
    }
    setNotes("");
    setDate("");
    if (json.visite) setRows((r) => [json.visite, ...r]);
    router.refresh();
  }

  async function setStatus(id: string, status: string) {
    await fetch("/api/visites", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status }),
    });
    setRows((r) => r.map((v) => (v.id === id ? { ...v, status } : v)));
    router.refresh();
  }

  const titre = (id?: string) => biens.find((b) => b.id === id)?.titre || id || "—";

  return (
    <div className="space-y-6">
      <form onSubmit={create} className="rounded-2xl border bg-white p-4 grid sm:grid-cols-2 gap-3">
        <h2 className="sm:col-span-2 font-semibold">Nouvelle demande de visite</h2>
        {err ? <p className="sm:col-span-2 text-sm text-red-600">{err}</p> : null}
        <select className="border rounded-xl px-3 py-2" value={bienId} onChange={(e) => setBienId(e.target.value)} required>
          {biens.map((b) => (
            <option key={b.id} value={b.id}>{b.titre || b.id}</option>
          ))}
        </select>
        <input type="datetime-local" className="border rounded-xl px-3 py-2" value={date} onChange={(e) => setDate(e.target.value)} />
        <input className="border rounded-xl px-3 py-2 sm:col-span-2" placeholder="Notes client" value={notes} onChange={(e) => setNotes(e.target.value)} />
        <button disabled={loading || !biens.length} className="rounded-xl bg-blue-600 text-white px-4 py-2 text-sm sm:col-span-2">
          {loading ? "…" : "Créer la visite"}
        </button>
      </form>

      <div className="space-y-2">
        {rows.length === 0 ? (
          <p className="text-slate-500 text-sm">Aucune visite.</p>
        ) : (
          rows.map((v) => (
            <div key={v.id} className="rounded-xl border bg-white p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <p className="font-medium">{titre(v.bien_id)}</p>
                <p className="text-xs text-slate-500">{v.notes_client || "—"} · {v.date_souhaitee || ""}</p>
                <p className="text-xs mt-1"><span className="px-2 py-0.5 rounded-full bg-slate-100">{v.status || "DEMANDE"}</span></p>
              </div>
              <div className="flex flex-wrap gap-2">
                {["CONFIRMEE", "REALISEE", "ANNULEE"].map((s) => (
                  <button key={s} type="button" onClick={() => setStatus(v.id, s)} className="text-xs border rounded-lg px-2 py-1 hover:bg-slate-50">
                    {s}
                  </button>
                ))}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
