"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";

type Agent = {
  id: string;
  full_name?: string;
  email?: string;
  agent_code?: string;
  phone?: string;
  is_active?: boolean;
};

export function AgentsManager({ initial }: { initial: Agent[] }) {
  const router = useRouter();
  const [show, setShow] = useState(false);
  const [form, setForm] = useState({
    email: "",
    password: "",
    full_name: "",
    agent_code: "",
    phone: "",
  });
  const [err, setErr] = useState("");
  const [ok, setOk] = useState("");
  const [loading, setLoading] = useState(false);

  async function create(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setErr("");
    setOk("");
    const res = await fetch("/api/agents", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    const json = await res.json();
    setLoading(false);
    if (!res.ok) {
      setErr(json.error || "Création impossible");
      return;
    }
    setOk(`Agent créé : ${json.email}`);
    setShow(false);
    setForm({ email: "", password: "", full_name: "", agent_code: "", phone: "" });
    router.refresh();
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <p className="text-sm text-slate-500">{initial.length} agent(s)</p>
        <button type="button" onClick={() => setShow((v) => !v)} className="rounded-xl bg-blue-600 text-white px-4 py-2 text-sm font-medium">
          + Créer un agent
        </button>
      </div>
      {err ? <p className="text-sm text-red-600">{err}</p> : null}
      {ok ? <p className="text-sm text-emerald-600">{ok}</p> : null}
      {show && (
        <form onSubmit={create} className="rounded-2xl border bg-white p-4 grid sm:grid-cols-2 gap-3">
          <input className="border rounded-xl px-3 py-2" placeholder="Nom complet" value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} />
          <input className="border rounded-xl px-3 py-2" placeholder="Code agent" value={form.agent_code} onChange={(e) => setForm({ ...form, agent_code: e.target.value })} />
          <input className="border rounded-xl px-3 py-2" type="email" required placeholder="Email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          <input className="border rounded-xl px-3 py-2" type="password" required placeholder="Mot de passe temporaire" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
          <input className="border rounded-xl px-3 py-2 sm:col-span-2" placeholder="Téléphone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
          <button type="submit" disabled={loading} className="rounded-xl bg-slate-900 text-white px-4 py-2 text-sm sm:col-span-2">
            {loading ? "Création…" : "Créer"}
          </button>
        </form>
      )}
      <div className="rounded-2xl border bg-white overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-left text-slate-500">
            <tr>
              <th className="p-3">Nom</th>
              <th className="p-3">Email</th>
              <th className="p-3">Code</th>
              <th className="p-3">Téléphone</th>
            </tr>
          </thead>
          <tbody>
            {initial.map((a) => (
              <tr key={a.id} className="border-t">
                <td className="p-3 font-medium">{a.full_name || "—"}</td>
                <td className="p-3">{a.email || "—"}</td>
                <td className="p-3">{a.agent_code || "—"}</td>
                <td className="p-3">{a.phone || "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
