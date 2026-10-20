"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, UserPlus, Trash2 } from "lucide-react";

type U = {
  id: string;
  email?: string;
  full_name?: string;
  role?: string;
  is_active?: boolean;
};

const ROLES = [
  { value: "CLIENT", label: "CLIENT (chercheur)" },
  { value: "PROPRIETAIRE", label: "PROPRIETAIRE" },
  { value: "AGENT", label: "AGENT" },
  { value: "INVESTISSEUR", label: "INVESTISSEUR" },
  { value: "SUPER_ADMIN", label: "SUPER_ADMIN" },
];

export function UsersManager({ initial }: { initial: U[] }) {
  const router = useRouter();
  const [rows, setRows] = useState(initial);
  const [pwdId, setPwdId] = useState<string | null>(null);
  const [pwd, setPwd] = useState("");
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState({
    email: "",
    password: "",
    full_name: "",
    role: "PROPRIETAIRE",
  });

  async function setRole(id: string, role: string) {
    setErr("");
    setMsg("");
    setBusy(id);
    try {
      const res = await fetch("/api/admin/users", {
        method: "PATCH",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, role }),
      });
      const j = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErr(j.error || "Erreur rôle");
        setBusy(null);
        return;
      }
      setRows((r) => r.map((u) => (u.id === id ? { ...u, role } : u)));
      setMsg("Rôle mis à jour");
      router.refresh();
    } catch {
      setErr("Erreur réseau");
    }
    setBusy(null);
  }

  async function toggleActive(id: string, is_active: boolean) {
    setErr("");
    setBusy(id);
    try {
      const res = await fetch("/api/admin/users", {
        method: "PATCH",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, is_active }),
      });
      const j = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErr(j.error || "Erreur statut");
        setBusy(null);
        return;
      }
      setRows((r) => r.map((u) => (u.id === id ? { ...u, is_active } : u)));
      setMsg(is_active ? "Compte activé" : "Compte désactivé");
      router.refresh();
    } catch {
      setErr("Erreur réseau");
    }
    setBusy(null);
  }

  async function resetPwd() {
    if (!pwdId || !pwd) return;
    setErr("");
    setMsg("");
    setBusy(pwdId);
    try {
      const res = await fetch("/api/admin/users", {
        method: "PATCH",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: pwdId, new_password: pwd }),
      });
      const j = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErr(j.error || "Reset impossible");
        setBusy(null);
        return;
      }
      setMsg("Mot de passe mis à jour");
      setPwd("");
      setPwdId(null);
    } catch {
      setErr("Erreur réseau");
    }
    setBusy(null);
  }

  async function createUser(e: FormEvent) {
    e.preventDefault();
    setErr("");
    setMsg("");
    setCreating(true);
    try {
      const res = await fetch("/api/admin/users", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const j = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErr(j.error || "Création impossible");
        setCreating(false);
        return;
      }
      const u = j.user as U;
      if (u?.id) setRows((r) => [u, ...r]);
      setMsg(`Compte créé : ${u?.email || form.email}`);
      setForm({ email: "", password: "", full_name: "", role: "PROPRIETAIRE" });
      setShowCreate(false);
      router.refresh();
    } catch {
      setErr("Erreur réseau");
    }
    setCreating(false);
  }

  async function deleteUser(id: string, email?: string) {
    if (
      !confirm(
        `Supprimer définitivement ${email || id} ?\nCompte Auth + profil. Irréversible.`
      )
    ) {
      return;
    }
    setErr("");
    setMsg("");
    setBusy(id);
    try {
      const res = await fetch("/api/admin/users", {
        method: "DELETE",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
      });
      const j = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErr(j.error || "Suppression impossible");
        setBusy(null);
        return;
      }
      setRows((r) => r.filter((u) => u.id !== id));
      setMsg("Utilisateur supprimé");
      if (j.warning) setErr(String(j.warning));
      router.refresh();
    } catch {
      setErr("Erreur réseau");
    }
    setBusy(null);
  }

  const input =
    "w-full border border-slate-200 rounded-xl px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-orange-500/30";

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-slate-500">{rows.length} utilisateur(s)</p>
        <button
          type="button"
          onClick={() => setShowCreate((v) => !v)}
          className="inline-flex items-center gap-2 rounded-xl bg-orange-500 text-white px-4 py-2.5 text-sm font-semibold hover:bg-orange-400"
        >
          <UserPlus className="w-4 h-4" />
          {showCreate ? "Fermer" : "Créer un accès"}
        </button>
      </div>

      {showCreate ? (
        <form
          onSubmit={createUser}
          className="rounded-2xl border border-orange-200 bg-orange-50/40 p-4 space-y-3"
        >
          <h2 className="font-semibold text-slate-900">Nouvel utilisateur</h2>
          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="text-xs text-slate-600">Nom complet</label>
              <input
                className={input}
                value={form.full_name}
                onChange={(e) => setForm((f) => ({ ...f, full_name: e.target.value }))}
                placeholder="Jean Kouassi"
              />
            </div>
            <div>
              <label className="text-xs text-slate-600">E-mail *</label>
              <input
                className={input}
                type="email"
                required
                value={form.email}
                onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                placeholder="user@email.com"
              />
            </div>
            <div>
              <label className="text-xs text-slate-600">Mot de passe * (min. 6)</label>
              <input
                className={input}
                type="text"
                required
                minLength={6}
                value={form.password}
                onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))}
                placeholder="••••••••"
              />
            </div>
            <div>
              <label className="text-xs text-slate-600">Rôle</label>
              <select
                className={input}
                value={form.role}
                onChange={(e) => setForm((f) => ({ ...f, role: e.target.value }))}
              >
                {ROLES.map((r) => (
                  <option key={r.value} value={r.value}>
                    {r.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <button
            type="submit"
            disabled={creating}
            className="rounded-xl bg-slate-900 text-white px-4 py-2.5 text-sm font-semibold disabled:opacity-60 inline-flex items-center gap-2"
          >
            {creating ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
            Créer le compte
          </button>
        </form>
      ) : null}

      {msg ? (
        <p className="text-sm text-emerald-700 bg-emerald-50 border border-emerald-100 rounded-xl px-3 py-2">
          {msg}
        </p>
      ) : null}
      {err ? (
        <p className="text-sm text-red-700 bg-red-50 border border-red-100 rounded-xl px-3 py-2">
          {err}
        </p>
      ) : null}

      {pwdId ? (
        <div className="rounded-2xl border bg-white p-4 flex flex-wrap gap-2 items-end">
          <div className="flex-1 min-w-[180px]">
            <label className="text-xs text-slate-600">Nouveau mot de passe</label>
            <input
              className={input}
              type="text"
              value={pwd}
              onChange={(e) => setPwd(e.target.value)}
              placeholder="min. 6 caractères"
            />
          </div>
          <button
            type="button"
            onClick={resetPwd}
            className="rounded-xl bg-slate-900 text-white px-4 py-2 text-sm font-medium"
          >
            Appliquer
          </button>
          <button
            type="button"
            onClick={() => setPwdId(null)}
            className="rounded-xl border px-4 py-2 text-sm"
          >
            Annuler
          </button>
        </div>
      ) : null}

      <div className="space-y-3">
        {rows.map((u) => (
          <div key={u.id} className="rounded-2xl border bg-white p-4 space-y-2">
            <div className="flex justify-between gap-2 flex-wrap">
              <div>
                <p className="font-semibold">{u.full_name || "—"}</p>
                <p className="text-sm text-slate-500">{u.email || "—"}</p>
              </div>
              <span
                className={`text-xs px-2 py-1 rounded-full h-fit ${
                  u.is_active === false
                    ? "bg-red-50 text-red-600"
                    : "bg-emerald-50 text-emerald-700"
                }`}
              >
                {u.is_active === false ? "Inactif" : "Actif"}
              </span>
            </div>
            <div className="flex flex-wrap gap-2 items-center">
              <select
                className="border rounded-lg px-2 py-1.5 text-sm"
                value={u.role || "CLIENT"}
                disabled={busy === u.id}
                onChange={(e) => setRole(u.id, e.target.value)}
              >
                {ROLES.map((r) => (
                  <option key={r.value} value={r.value}>
                    {r.label}
                  </option>
                ))}
              </select>
              <button
                type="button"
                className="text-xs border rounded-lg px-2.5 py-1.5"
                onClick={() => setPwdId(u.id)}
              >
                Reset MDP
              </button>
              <button
                type="button"
                disabled={busy === u.id}
                className="text-xs border rounded-lg px-2.5 py-1.5"
                onClick={() => toggleActive(u.id, u.is_active === false)}
              >
                {u.is_active === false ? "Activer" : "Désactiver"}
              </button>
              <button
                type="button"
                disabled={busy === u.id}
                onClick={() => deleteUser(u.id, u.email)}
                className="text-xs border border-red-200 text-red-700 rounded-lg px-2.5 py-1.5 inline-flex items-center gap-1 hover:bg-red-50"
              >
                <Trash2 className="w-3 h-3" />
                Supprimer
              </button>
            </div>
          </div>
        ))}
        {rows.length === 0 ? (
          <p className="text-center text-slate-500 text-sm py-8">Aucun utilisateur.</p>
        ) : null}
      </div>
    </div>
  );
}
