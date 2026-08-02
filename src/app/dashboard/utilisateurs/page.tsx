"use client";

import { useEffect, useState } from "react";
import { Users, Key, Mail, Save, Search } from "lucide-react";

type UserRow = {
  id: string;
  email: string;
  full_name: string;
  role: string;
  agent_code: string | null;
  is_active: boolean;
  phone: string | null;
  created_at: string;
};

export default function UtilisateursPage() {
  const [users, setUsers] = useState<UserRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [editId, setEditId] = useState<string | null>(null);
  const [form, setForm] = useState({ email: "", full_name: "", password: "" });
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");
  const [saving, setSaving] = useState(false);

  async function load() {
    setLoading(true);
    const res = await fetch("/api/admin/users");
    const data = await res.json();
    if (res.ok) setUsers(data.users || []);
    else setErr(data.error || "Erreur");
    setLoading(false);
  }

  useEffect(() => { load(); }, []);

  function openEdit(u: UserRow) {
    setEditId(u.id);
    setForm({ email: u.email, full_name: u.full_name, password: "" });
    setMsg("");
    setErr("");
  }

  async function save() {
    if (!editId) return;
    setSaving(true);
    setErr("");
    setMsg("");
    const body: Record<string, string> = { user_id: editId };
    if (form.email) body.email = form.email;
    if (form.full_name) body.full_name = form.full_name;
    if (form.password && form.password.length >= 6) body.password = form.password;

    const res = await fetch("/api/admin/users", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = await res.json();
    setSaving(false);
    if (!res.ok) {
      setErr(data.error || "Erreur");
      return;
    }
    setMsg("Identifiants mis à jour. L'utilisateur peut se connecter avec les nouvelles infos.");
    setForm((f) => ({ ...f, password: "" }));
    load();
  }

  async function toggleActive(u: UserRow) {
    await fetch("/api/admin/users", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ user_id: u.id, is_active: !u.is_active }),
    });
    load();
  }

  const filtered = users.filter((u) => {
    const q = search.toLowerCase();
    if (!q) return true;
    return (
      u.email?.toLowerCase().includes(q) ||
      u.full_name?.toLowerCase().includes(q) ||
      u.agent_code?.toLowerCase().includes(q) ||
      u.role?.toLowerCase().includes(q)
    );
  });

  return (
    <div>
      <h1 className="text-2xl font-bold text-slate-900 mb-1 flex items-center gap-2">
        <Users className="w-6 h-6" /> Utilisateurs
      </h1>
      <p className="text-slate-500 text-sm mb-6">
        Réinitialiser mot de passe, modifier e-mail / nom — Super Admin
      </p>

      {(msg || err) && (
        <div className={`mb-4 rounded-xl px-4 py-3 text-sm ${err ? "bg-red-50 text-red-700 border border-red-200" : "bg-emerald-50 text-emerald-700 border border-emerald-200"}`}>
          {err || msg}
        </div>
      )}

      <div className="relative mb-4 max-w-md">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Rechercher nom, email, code..."
          className="w-full pl-9 pr-3 py-2.5 rounded-xl border text-sm outline-none focus:ring-2 focus:ring-blue-500"
        />
      </div>

      {loading ? (
        <p className="text-slate-400">Chargement...</p>
      ) : (
        <div className="space-y-3">
          {filtered.map((u) => (
            <div key={u.id} className="bg-white rounded-2xl border p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="font-semibold text-slate-900">{u.full_name}</p>
                  <p className="text-sm text-slate-500">{u.email}</p>
                  <div className="flex flex-wrap gap-2 mt-1.5">
                    <span className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-blue-50 text-blue-700">{u.role}</span>
                    {u.agent_code && (
                      <span className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">{u.agent_code}</span>
                    )}
                    <span className={`text-[10px] font-medium px-2 py-0.5 rounded-full ${u.is_active ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-600"}`}>
                      {u.is_active ? "Actif" : "Désactivé"}
                    </span>
                  </div>
                </div>
                <div className="flex gap-2">
                  <button type="button" onClick={() => openEdit(u)}
                    className="px-3 py-1.5 rounded-lg bg-blue-50 text-blue-700 text-sm font-medium hover:bg-blue-100">
                    Modifier login
                  </button>
                  <button type="button" onClick={() => toggleActive(u)}
                    className="px-3 py-1.5 rounded-lg border text-sm text-slate-600 hover:bg-slate-50">
                    {u.is_active ? "Désactiver" : "Activer"}
                  </button>
                </div>
              </div>

              {editId === u.id && (
                <div className="mt-4 pt-4 border-t space-y-3">
                  <div>
                    <label className="text-xs text-slate-500 flex items-center gap-1"><Mail className="w-3 h-3" /> E-mail (login)</label>
                    <input value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })}
                      className="mt-1 w-full px-3 py-2 rounded-xl border text-sm outline-none focus:ring-2 focus:ring-blue-500" />
                  </div>
                  <div>
                    <label className="text-xs text-slate-500">Nom complet</label>
                    <input value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                      className="mt-1 w-full px-3 py-2 rounded-xl border text-sm outline-none focus:ring-2 focus:ring-blue-500" />
                  </div>
                  <div>
                    <label className="text-xs text-slate-500 flex items-center gap-1"><Key className="w-3 h-3" /> Nouveau mot de passe (min. 6 caractères)</label>
                    <input type="text" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })}
                      placeholder="Laisser vide pour ne pas changer"
                      className="mt-1 w-full px-3 py-2 rounded-xl border text-sm outline-none focus:ring-2 focus:ring-blue-500" />
                  </div>
                  <div className="flex gap-2">
                    <button type="button" onClick={save} disabled={saving}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-orange-500 text-white text-sm font-medium hover:bg-orange-600 disabled:opacity-50">
                      <Save className="w-4 h-4" /> {saving ? "..." : "Enregistrer"}
                    </button>
                    <button type="button" onClick={() => setEditId(null)} className="px-4 py-2 rounded-xl border text-sm">
                      Annuler
                    </button>
                  </div>
                </div>
              )}
            </div>
          ))}
          {filtered.length === 0 && (
            <p className="text-center text-slate-400 py-8">Aucun utilisateur</p>
          )}
        </div>
      )}
    </div>
  );
}
