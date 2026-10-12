"use client";

import { useEffect, useState } from "react";
import { Bell } from "lucide-react";

type N = {
  id: string;
  title?: string;
  body?: string;
  read?: boolean;
  created_at?: string;
  email_to?: string;
};

export default function NotificationsPage() {
  const [rows, setRows] = useState<N[]>([]);
  const [emailHint, setEmailHint] = useState("");

  async function load() {
    const res = await fetch("/api/notifications");
    const json = await res.json();
    if (res.ok) setRows(json.notifications || []);
  }

  useEffect(() => {
    load();
    const t = setInterval(load, 8000);
    return () => clearInterval(t);
  }, []);

  async function markRead(id: string) {
    await fetch("/api/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id }),
    });
    load();
  }

  return (
    <div className="max-w-2xl">
      <h1 className="text-2xl font-bold mb-1 flex items-center gap-2">
        <Bell className="w-6 h-6 text-amber-500" /> Notifications
      </h1>
      <p className="text-slate-500 text-sm mb-4">
        Alertes in-app (rafraîchissement auto). Pour l&apos;e-mail, utilisez le lien ci-dessous.
      </p>
      <div className="mb-4 flex gap-2">
        <input
          className="flex-1 border rounded-xl px-3 py-2 text-sm"
          placeholder="Votre email pour ouvrir un brouillon"
          value={emailHint}
          onChange={(e) => setEmailHint(e.target.value)}
        />
        <a
          className="rounded-xl border px-3 py-2 text-sm"
          href={`mailto:${emailHint || ""}?subject=${encodeURIComponent("KTP Immobilier")}&body=${encodeURIComponent("Bonjour,")}`}
        >
          E-mail
        </a>
      </div>
      <ul className="space-y-2">
        {rows.length === 0 ? (
          <li className="text-slate-500 text-sm">Aucune notification.</li>
        ) : (
          rows.map((n) => (
            <li
              key={n.id}
              className={`rounded-xl border p-3 ${n.read ? "bg-white" : "bg-amber-50 border-amber-100"}`}
            >
              <div className="flex justify-between gap-3">
                <div>
                  <p className="font-medium text-sm">{n.title || "Notification"}</p>
                  <p className="text-sm text-slate-600 mt-0.5">{n.body}</p>
                  <p className="text-[11px] text-slate-400 mt-1">{String(n.created_at || "").slice(0, 19)}</p>
                </div>
                {!n.read ? (
                  <button type="button" className="text-xs text-blue-600 shrink-0" onClick={() => markRead(n.id)}>
                    Lu
                  </button>
                ) : null}
              </div>
            </li>
          ))
        )}
      </ul>
    </div>
  );
}
