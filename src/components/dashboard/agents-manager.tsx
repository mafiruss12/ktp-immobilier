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
  const [rows, setRows] = useState(initial);
  const [show, setShow] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [form, setForm] = useState({
    email: "",
    password: "",
    full_name: "",
    agent_code: "",
    phone: "",
  });
  const [editForm, setEditForm] = useState({
    full_name: "",
    agent_code: "",
    phone: "",
    is_active: true,
  });
  const [err, setErr] = useState("");
  const [ok, setOk] = useState("");
  const [loading, setLoading] = useState(false);

  async function create(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setErr("");
    setOk("");
    try {
      const res = await fetch("/api/agents", {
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
      setOk(`Agent créé : ${json.email}`);
      setShow(false);
      setForm({ email: "", password: "", full_name: "", agent_code: "", phone: "" });
      if (json.id) {
        setRows((prev) => [
          {
            id: json.id,
            email: json.email,
            full_name: form.full_name,
            agent_code: form.agent_code,
            phone: form.phone,
            is_active: true,
          },
          ...prev,
        ]);
      }
      router.refresh();
    } catch {
      setErr("Erreur réseau");
    }
    setLoading(false);
  }

  function startEdit(a: Agent) {
    setEditId(a.id);
    setEditForm({
      full_name: a.full_name || "",
      agent_code: a.agent_code || "",
      phone: a.phone || "",
      is_active: a.is_active !== false,
    });
    setErr("");
    setOk("");
  }

  async function saveEdit(e: FormEvent) {
    e.preventDefault();
    if (!editId) return;
    setLoading(true);
    setErr("");
    try {
      const res = await fetch("/api/agents", {
        method: "PATCH",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: editId, ...editForm }),
      });
      const json = await res.json();
      if (!res.ok) {
        setErr(json.error || "Modification impossible");
        setLoading(false);
        return;
      }
      setRows((prev) =>
        prev.map((r) => (r.id === editId ? { ...r, ...editForm } : r))
      );
      setEditId(null);
      setOk("Agent mis à jour");
      router.refresh();
    } catch {
      setErr("Erreur réseau");
    }
    setLoading(false);
  }

  async function deactivate(id: string, name: string) {
    if (!confirm(`Désactiver l'agent « ${name} » ?`)) return;
    setErr("");
    try {
      const res = await fetch("/api/agents", {
        method: "DELETE",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErr(json.error || "Désactivation impossible");
        return;
      }
      setRows((prev) => prev.filter((r) => r.id !== id));
      router.refresh();
    } catch {
      setErr("Erreur réseau");
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center flex-wrap gap-2">
        <p className="text-sm text-slate-500">{rows.length} agent(s)</p>
        <button
          type="button"
          onClick={() => {
            setShow((v) => !v);
            setEditId(null);
          }}
          className="rounded-xl bg-blue-600 text-white px-4 py-2.5 text-sm font-semibold shadow-md"
        >
          + Créer un agent
        </button>
      </div>
      {err ? <p className="text-sm text-red-600 bg-red-50 p-3 rounded-xl">{err}</p> : null}
      {ok ? <p className="text-sm text-emerald-700 bg-emerald-50 p-3 rounded-xl">{ok}</p> : null}

      {show && (
        <form onSubmit={create} className="rounded-2xl border bg-white p-4 grid sm:grid-cols-2 gap-3">
          <input className="border rounded-xl px-3 py-2" placeholder="Nom complet" value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} />
          <input className="border rounded-xl px-3 py-2" placeholder="Code agent" value={form.agent_code} onChange={(e) => setForm({ ...form, agent_code: e.target.value })} />
          <input className="border rounded-xl px-3 py-2" type="email" required placeholder="Email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          <input className="border rounded-xl px-3 py-2" type="password" required placeholder="Mot de passe temporaire" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
          <input className="border rounded-xl px-3 py-2 sm:col-span-2" placeholder="Téléphone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
          <button type="submit" disabled={loading} className="rounded-xl bg-slate-900 text-white px-4 py-2 text-sm sm:col-span-2 font-medium disabled:opacity-50">
            {loading ? "Création…" : "Créer"}
          </button>
        </form>
      )}

      {editId && (
        <form onSubmit={saveEdit} className="rounded-2xl border border-blue-100 bg-blue-50/50 p-4 grid sm:grid-cols-2 gap-3">
          <h3 className="sm:col-span-2 font-semibold">Modifier l&apos;agent</h3>
          <input className="border rounded-xl px-3 py-2" placeholder="Nom" value={editForm.full_name} onChange={(e) => setEditForm({ ...editForm, full_name: e.target.value })} />
          <input className="border rounded-xl px-3 py-2" placeholder="Code" value={editForm.agent_code} onChange={(e) => setEditForm({ ...editForm, agent_code: e.target.value })} />
          <input className="border rounded-xl px-3 py-2" placeholder="Téléphone" value={editForm.phone} onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })} />
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={editForm.is_active} onChange={(e) => setEditForm({ ...editForm, is_active: e.target.checked })} />
            Actif
          </label>
          <div className="sm:col-span-2 flex gap-2">
            <button type="submit" disabled={loading} className="rounded-xl bg-blue-600 text-white px-4 py-2 text-sm font-medium">
              Enregistrer
            </button>
            <button type="button" onClick={() => setEditId(null)} className="rounded-xl border px-4 py-2 text-sm">
              Annuler
            </button>
          </div>
        </form>
      )}

      <div className="space-y-3">
        {rows.map((a) => (
          <div key={a.id} className="rounded-2xl border bg-white p-4 flex flex-col sm:flex-row sm:items-center gap-3 justify-between">
            <div>
              <p className="font-semibold text-slate-900">{a.full_name || "—"}</p>
              <p className="text-sm text-slate-500">{a.email}</p>
              <p className="text-xs text-slate-400">
                {a.agent_code || "Sans code"} · {a.phone || "—"}
                {a.is_active === false ? " · Inactif" : ""}
              </p>
            </div>
            <div className="flex gap-2 shrink-0">
              <button type="button" onClick={() => startEdit(a)} className="px-3 py-2 rounded-xl bg-blue-600 text-white text-sm font-medium">
                Modifier
              </button>
              <button
                type="button"
                onClick={() => deactivate(a.id, a.full_name || a.email || "agent")}
                className="px-3 py-2 rounded-xl border border-red-200 text-red-600 text-sm font-medium"
              >
                Désactiver
              </button>
            </div>
          </div>
        ))}
        {rows.length === 0 ? (
          <p className="text-center text-slate-500 text-sm py-8">Aucun agent. Créez-en un.</p>
        ) : null}
      </div>
    </div>
  );
}
