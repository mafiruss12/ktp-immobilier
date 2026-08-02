"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Bell } from "lucide-react";
import Link from "next/link";

type Notif = {
  id: string;
  title: string;
  body: string | null;
  type: string | null;
  link: string | null;
  is_read: boolean;
  created_at: string;
};

export default function NotificationsPage() {
  const [list, setList] = useState<Notif[]>([]);

  async function load() {
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    const { data } = await supabase
      .from("notifications")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(50);
    setList(data || []);
  }

  useEffect(() => { load(); }, []);

  async function markRead(id: string) {
    const supabase = createClient();
    await supabase.from("notifications").update({ is_read: true }).eq("id", id);
    load();
  }

  async function markAllRead() {
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    await supabase.from("notifications").update({ is_read: true }).eq("user_id", user.id).eq("is_read", false);
    load();
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
            <Bell className="w-6 h-6" /> Notifications
          </h1>
          <p className="text-slate-500 text-sm">Alertes plateforme, visites, validations</p>
        </div>
        {list.some((n) => !n.is_read) && (
          <button type="button" onClick={markAllRead} className="text-sm text-blue-600 hover:underline">
            Tout marquer comme lu
          </button>
        )}
      </div>

      <div className="space-y-2">
        {list.length === 0 && (
          <div className="bg-white rounded-2xl border p-10 text-center text-slate-500">
            Aucune notification pour le moment.
          </div>
        )}
        {list.map((n) => (
          <div
            key={n.id}
            className={`bg-white rounded-xl border p-4 flex gap-3 ${!n.is_read ? "border-l-4 border-l-orange-500" : ""}`}
          >
            <div className="flex-1 min-w-0">
              <p className={`text-sm ${!n.is_read ? "font-semibold" : "font-medium"} text-slate-900`}>{n.title}</p>
              {n.body && <p className="text-sm text-slate-500 mt-0.5">{n.body}</p>}
              <p className="text-xs text-slate-400 mt-1">
                {new Date(n.created_at).toLocaleString("fr-FR")}
              </p>
            </div>
            <div className="flex flex-col gap-1 shrink-0">
              {n.link && (
                <Link href={n.link} className="text-xs text-blue-600 hover:underline">Voir</Link>
              )}
              {!n.is_read && (
                <button type="button" onClick={() => markRead(n.id)} className="text-xs text-slate-500 hover:text-slate-700">
                  Lu
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
