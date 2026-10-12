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

  async function setRole(id: string, role: string) {
    setErr("");
    const res = await fetch("/api/admin/users", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, role }),
    });
    if (!res.ok) {
      const j = await res.json();
      setErr(j.error || "Erreur");
      return;
    }
    setRows((r) => r.map((u) => (u.id === id ? { ...u, role } : u)));
    setMsg("Rôle mis à jour");
    router.refresh();
  }

  async function resetPwd() {
    if (!pwdId || !pwd) return;
    setErr("");
    const res = await fetch("/api/admin/users", {
      method: "PATCH",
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
  }

  return (
    <div className="space-y-4">
      {msg ? <p className="text-sm text-emerald-600">{msg}</p> : null}
      {err ? <p className="text-sm text-red-600">{err}</p> : null}
      {pwdId ? (
        <div className="rounded-xl border bg-white p-4 flex flex-col sm:flex-row gap-2">
          <input
            type="text"
            className="border rounded-xl px-3 py-2 flex-1"
            placeholder="Nouveau mot de passe temporaire"
            value={pwd}
            onChange={(e) => setPwd(e.target.value)}
          />
          <button type="button" onClick={resetPwd} className="rounded-xl bg-slate-900 text-white px-4 py-2 text-sm">
            Appliquer
          </button>
          <button type="button" onClick={() => setPwdId(null)} className="rounded-xl border px-4 py-2 text-sm">
            Annuler
          </button>
        </div>
      ) : null}
      <div className="rounded-2xl border bg-white overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-left text-slate-500">
            <tr>
              <th className="p-3">Nom</th>
              <th className="p-3">Email</th>
              <th className="p-3">Rôle</th>
              <th className="p-3">Actions</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((u) => (
              <tr key={u.id} className="border-t">
                <td className="p-3">{u.full_name || "—"}</td>
                <td className="p-3">{u.email || "—"}</td>
                <td className="p-3">
                  <select
                    className="border rounded-lg px-2 py-1"
                    value={u.role || "CLIENT"}
                    onChange={(e) => setRole(u.id, e.target.value)}
                  >
                    <option value="CLIENT">CLIENT</option>
                    <option value="AGENT">AGENT</option>
                    <option value="SUPER_ADMIN">SUPER_ADMIN</option>
                  </select>
                </td>
                <td className="p-3">
                  <button type="button" className="text-xs text-blue-600" onClick={() => setPwdId(u.id)}>
                    Reset MDP
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
