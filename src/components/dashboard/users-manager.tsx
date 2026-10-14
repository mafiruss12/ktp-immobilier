"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

type U = {
  id: string;
  email?: string;
  full_name?: string;
  role?: string;
  is_active?: boolean;
};

export function UsersManager({ initial }: { initial: U[] }) {
  const router = useRouter();
  const [rows, setRows] = useState(initial);
  const [pwdId, setPwdId] = useState<string | null>(null);
  const [pwd, setPwd] = useState("");
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState<string | null>(null);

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
    try {
      const res = await fetch("/api/admin/users", {
        method: "PATCH",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: pwdId, new_password: pwd }),
      });
      const j = await res.json();
      if (!res.ok) {
        setErr(j.error || "Reset impossible");
        return;
      }
      setMsg("Mot de passe réinitialisé");
      setPwdId(null);
      setPwd("");
    } catch {
      setErr("Erreur réseau");
    }
  }

  return (
    <div className="space-y-4">
      {msg ? <p className="text-sm text-emerald-700 bg-emerald-50 p-3 rounded-xl">{msg}</p> : null}
      {err ? <p className="text-sm text-red-600 bg-red-50 p-3 rounded-xl">{err}</p> : null}
      {pwdId ? (
        <div className="rounded-xl border bg-white p-4 flex flex-col sm:flex-row gap-2">
          <input
            type="text"
            className="border rounded-xl px-3 py-2 flex-1"
            placeholder="Nouveau mot de passe temporaire (min. 6)"
            value={pwd}
            onChange={(e) => setPwd(e.target.value)}
          />
          <button type="button" onClick={resetPwd} className="rounded-xl bg-slate-900 text-white px-4 py-2 text-sm font-medium">
            Appliquer
          </button>
          <button type="button" onClick={() => setPwdId(null)} className="rounded-xl border px-4 py-2 text-sm">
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
              <span className={`text-xs px-2 py-1 rounded-full h-fit ${u.is_active === false ? "bg-red-50 text-red-600" : "bg-emerald-50 text-emerald-700"}`}>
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
                <option value="CLIENT">CLIENT</option>
                <option value="AGENT">AGENT</option>
                <option value="SUPER_ADMIN">SUPER_ADMIN</option>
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
