"use client";

import { useEffect, useState } from "react";
import { Bell } from "lucide-react";

type N = {
  id: string;
  title?: string;
  body?: string;
  read?: boolean;
  created_at?: string;
};

export default function NotificationsPage() {
  const [rows, setRows] = useState<N[]>([]);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState<string | null>(null);

  async function load() {
    try {
      const res = await fetch("/api/notifications", { credentials: "include" });
      const json = await res.json();
      if (res.ok) setRows(json.notifications || []);
      else setErr(json.error || "Chargement impossible");
    } catch {
      setErr("Erreur réseau");
    }
  }

  useEffect(() => {
    load();
    const t = setInterval(load, 12000);
    return () => clearInterval(t);
  }, []);

  async function markRead(id: string) {
    setBusy(id);
    setErr("");
    try {
      const res = await fetch("/api/notifications", {
        method: "PATCH",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, read: true }),
      });
      if (!res.ok) {
        const j = await res.json().catch(() => ({}));
        setErr(j.error || "Impossible de marquer comme lu");
        setBusy(null);
        return;
      }
      setRows((r) => r.map((n) => (n.id === id ? { ...n, read: true } : n)));
    } catch {
      setErr("Erreur réseau");
    }
    setBusy(null);
  }

  async function remove(id: string) {
    if (!confirm("Supprimer cette notification ?")) return;
    setBusy(id);
    setErr("");
    try {
      const res = await fetch("/api/notifications", {
        method: "DELETE",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
      });
      if (!res.ok) {
        const j = await res.json().catch(() => ({}));
        setErr(j.error || "Suppression impossible");
        setBusy(null);
        return;
      }
      setRows((r) => r.filter((n) => n.id !== id));
    } catch {
      setErr("Erreur réseau");
    }
    setBusy(null);
  }

  return (
    <div className="max-w-2xl">
      <h1 className="text-2xl font-bold mb-1 flex items-center gap-2">
        <Bell className="w-6 h-6 text-amber-500" /> Notifications
      </h1>
      <p className="text-slate-500 text-sm mb-4">
        Alertes in-app — marquer comme lu ou supprimer
      </p>
      {err ? <p className="text-sm text-red-600 bg-red-50 p-3 rounded-xl mb-3">{err}</p> : null}
      <ul className="space-y-2">
        {rows.length === 0 ? (
          <li className="text-slate-500 text-sm text-center py-8">Aucune notification.</li>
        ) : (
          rows.map((n) => (
            <li
              key={n.id}
              className={`rounded-2xl border p-4 ${n.read ? "bg-white" : "bg-amber-50 border-amber-100"}`}
            >
              <div className="flex justify-between gap-2">
                <div>
                  <p className="font-semibold text-slate-900">{n.title || "Notification"}</p>
                  <p className="text-sm text-slate-600 mt-1">{n.body || ""}</p>
                  {n.created_at ? (
                    <p className="text-[10px] text-slate-400 mt-1">{n.created_at}</p>
                  ) : null}
                </div>
              </div>
              <div className="flex gap-2 mt-3">
                {!n.read ? (
                  <button
                    type="button"
                    disabled={busy === n.id}
                    onClick={() => markRead(n.id)}
                    className="text-xs px-3 py-1.5 rounded-lg bg-blue-600 text-white"
                  >
                    Marquer lu
                  </button>
                ) : null}
                <button
                  type="button"
                  disabled={busy === n.id}
                  onClick={() => remove(n.id)}
                  className="text-xs px-3 py-1.5 rounded-lg border border-red-200 text-red-600"
                >
                  Supprimer
                </button>
              </div>
            </li>
          ))
        )}
      </ul>
    </div>
  );
}
