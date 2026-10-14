"use client";

import { FormEvent, useEffect, useState } from "react";

type M = { id: string; title?: string; status?: string; location?: string; notes?: string };

export default function MissionsPage() {
  const [rows, setRows] = useState<M[]>([]);
  const [form, setForm] = useState({ title: "", location: "", notes: "" });
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  async function load() {
    try {
      const res = await fetch("/api/missions", { credentials: "include" });
      const json = await res.json();
      if (res.ok) setRows(json.missions || []);
      else setErr(json.error || "Chargement impossible");
    } catch {
      setErr("Erreur réseau");
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function create(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setErr("");
    try {
      const res = await fetch("/api/missions", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const json = await res.json();
      if (!res.ok) {
        setErr(json.error || "Création impossible");
        setLoading(false);
        return;
      }
      setForm({ title: "", location: "", notes: "" });
      if (json.mission) setRows((r) => [json.mission, ...r]);
      else await load();
    } catch {
      setErr("Erreur réseau");
    }
    setLoading(false);
  }

  async function setStatus(id: string, status: string) {
    setBusyId(id);
    setErr("");
    try {
      const res = await fetch("/api/missions", {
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
      setRows((r) => r.map((m) => (m.id === id ? { ...m, status } : m)));
    } catch {
      setErr("Erreur réseau");
    }
    setBusyId(null);
  }

  async function remove(id: string) {
    if (!confirm("Supprimer cette mission ?")) return;
    setBusyId(id);
    setErr("");
    try {
      const res = await fetch("/api/missions", {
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
      setRows((r) => r.filter((m) => m.id !== id));
    } catch {
      setErr("Erreur réseau");
    }
    setBusyId(null);
  }

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Missions terrain</h1>
        <p className="text-sm text-slate-500">Créer, suivre et clôturer les sorties agents</p>
      </div>
      {err ? <p className="text-sm text-red-600 bg-red-50 p-3 rounded-xl">{err}</p> : null}
      <form onSubmit={create} className="rounded-2xl border bg-white p-4 space-y-3 shadow-sm">
        <input
          className="w-full border rounded-xl px-3 py-2"
          placeholder="Titre mission *"
          required
          value={form.title}
          onChange={(e) => setForm({ ...form, title: e.target.value })}
        />
        <input
          className="w-full border rounded-xl px-3 py-2"
          placeholder="Lieu"
          value={form.location}
          onChange={(e) => setForm({ ...form, location: e.target.value })}
        />
        <input
          className="w-full border rounded-xl px-3 py-2"
          placeholder="Notes"
          value={form.notes}
          onChange={(e) => setForm({ ...form, notes: e.target.value })}
        />
        <button
          type="submit"
          disabled={loading}
          className="rounded-xl bg-blue-600 text-white px-4 py-2.5 text-sm font-semibold disabled:opacity-50"
        >
          {loading ? "Création…" : "+ Créer la mission"}
        </button>
      </form>
      <ul className="space-y-3">
        {rows.map((m) => (
          <li key={m.id} className="rounded-2xl border bg-white p-4 space-y-2">
            <div className="flex justify-between gap-3">
              <div>
                <p className="font-medium text-slate-900">{m.title}</p>
                <p className="text-xs text-slate-500">
                  {m.location || "—"} · {m.status || "OUVERTE"}
                </p>
                {m.notes ? <p className="text-sm text-slate-600 mt-1">{m.notes}</p> : null}
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              {["OUVERTE", "EN_COURS", "TERMINEE"].map((s) => (
                <button
                  key={s}
                  type="button"
                  disabled={busyId === m.id}
                  onClick={() => setStatus(m.id, s)}
                  className={`text-xs px-2.5 py-1.5 rounded-lg border ${
                    m.status === s ? "bg-blue-600 text-white border-blue-600" : ""
                  }`}
                >
                  {s}
                </button>
              ))}
              <button
                type="button"
                disabled={busyId === m.id}
                onClick={() => remove(m.id)}
                className="text-xs px-2.5 py-1.5 rounded-lg border border-red-200 text-red-600 ml-auto"
              >
                Supprimer
              </button>
            </div>
          </li>
        ))}
        {rows.length === 0 ? (
          <li className="text-center text-slate-500 text-sm py-6">Aucune mission.</li>
        ) : null}
      </ul>
    </div>
  );
}
