"use client";

import { FormEvent, useEffect, useState } from "react";

type M = { id: string; title?: string; status?: string; location?: string; notes?: string };

export default function MissionsPage() {
  const [rows, setRows] = useState<M[]>([]);
  const [form, setForm] = useState({ title: "", location: "", notes: "" });

  async function load() {
    const res = await fetch("/api/missions");
    const json = await res.json();
    if (res.ok) setRows(json.missions || []);
  }
  useEffect(() => { load(); }, []);

  async function create(e: FormEvent) {
    e.preventDefault();
    await fetch("/api/missions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    setForm({ title: "", location: "", notes: "" });
    load();
  }

  async function done(id: string) {
    await fetch("/api/missions", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status: "TERMINEE" }),
    });
    load();
  }

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Missions terrain</h1>
        <p className="text-sm text-slate-500">Planifiez les sorties agents</p>
      </div>
      <form onSubmit={create} className="rounded-2xl border bg-white p-4 space-y-3">
        <input className="w-full border rounded-xl px-3 py-2" placeholder="Titre mission" required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
        <input className="w-full border rounded-xl px-3 py-2" placeholder="Lieu" value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} />
        <input className="w-full border rounded-xl px-3 py-2" placeholder="Notes" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
        <button className="rounded-xl bg-blue-600 text-white px-4 py-2 text-sm">Créer</button>
      </form>
      <ul className="space-y-2">
        {rows.map((m) => (
          <li key={m.id} className="rounded-xl border bg-white p-3 flex justify-between gap-3">
            <div>
              <p className="font-medium">{m.title}</p>
              <p className="text-xs text-slate-500">{m.location} · {m.status}</p>
            </div>
            {m.status !== "TERMINEE" ? (
              <button type="button" className="text-xs border rounded px-2 py-1" onClick={() => done(m.id)}>Terminer</button>
            ) : null}
          </li>
        ))}
      </ul>
    </div>
  );
}
