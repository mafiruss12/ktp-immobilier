"use client";

import { FormEvent, useEffect, useState } from "react";

type Doc = { id: string; full_name?: string; doc_type?: string; status?: string; notes?: string };

export default function KycPage() {
  const [rows, setRows] = useState<Doc[]>([]);
  const [form, setForm] = useState({ full_name: "", doc_type: "CNI", notes: "" });
  const [err, setErr] = useState("");

  async function load() {
    const res = await fetch("/api/kyc");
    const json = await res.json();
    if (res.ok) setRows(json.docs || []);
  }
  useEffect(() => { load(); }, []);

  async function create(e: FormEvent) {
    e.preventDefault();
    setErr("");
    const res = await fetch("/api/kyc", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    const json = await res.json();
    if (!res.ok) {
      setErr(json.error || "Erreur");
      return;
    }
    setForm({ full_name: "", doc_type: "CNI", notes: "" });
    load();
  }

  async function setStatus(id: string, status: string) {
    await fetch("/api/kyc", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status }),
    });
    load();
  }

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold">KYC</h1>
        <p className="text-sm text-slate-500">Dossiers d&apos;identité (enregistrement manuel)</p>
      </div>
      <form onSubmit={create} className="rounded-2xl border bg-white p-4 space-y-3">
        {err ? <p className="text-sm text-red-600">{err}</p> : null}
        <input className="w-full border rounded-xl px-3 py-2" placeholder="Nom complet" required value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} />
        <select className="w-full border rounded-xl px-3 py-2" value={form.doc_type} onChange={(e) => setForm({ ...form, doc_type: e.target.value })}>
          <option value="CNI">CNI</option>
          <option value="PASSEPORT">Passeport</option>
          <option value="ATTESTATION">Attestation</option>
        </select>
        <input className="w-full border rounded-xl px-3 py-2" placeholder="Notes" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
        <button className="rounded-xl bg-blue-600 text-white px-4 py-2 text-sm">Ajouter le dossier</button>
      </form>
      <ul className="space-y-2">
        {rows.map((d) => (
          <li key={d.id} className="rounded-xl border bg-white p-3 flex justify-between gap-3 items-center">
            <div>
              <p className="font-medium">{d.full_name}</p>
              <p className="text-xs text-slate-500">{d.doc_type} · {d.status}</p>
            </div>
            <div className="flex gap-1">
              <button type="button" className="text-xs border rounded px-2 py-1" onClick={() => setStatus(d.id, "VALIDE")}>Valider</button>
              <button type="button" className="text-xs border rounded px-2 py-1" onClick={() => setStatus(d.id, "REFUSE")}>Refuser</button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
