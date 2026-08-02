"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { History } from "lucide-react";

type Log = {
  id: string;
  action: string;
  entity_type: string | null;
  entity_id: string | null;
  details: Record<string, unknown> | null;
  created_at: string;
  profiles?: { full_name: string; agent_code: string | null } | null;
};

export default function ActivitePage() {
  const [logs, setLogs] = useState<Log[]>([]);

  useEffect(() => {
    async function load() {
      const supabase = createClient();
      const { data } = await supabase
        .from("journal_activites")
        .select("*, profiles:user_id(full_name, agent_code)")
        .order("created_at", { ascending: false })
        .limit(100);
      setLogs((data as unknown as Log[]) || []);
    }
    load();
  }, []);

  return (
    <div>
      <h1 className="text-2xl font-bold text-slate-900 mb-1 flex items-center gap-2">
        <History className="w-6 h-6" /> Historique d&apos;activité
      </h1>
      <p className="text-slate-500 text-sm mb-6">Qui a validé, soumis ou modifié quoi</p>

      <div className="space-y-2">
        {logs.length === 0 && (
          <div className="bg-white rounded-2xl border p-10 text-center text-slate-500">Aucune activité enregistrée.</div>
        )}
        {logs.map((l) => (
          <div key={l.id} className="bg-white rounded-xl border p-4 flex flex-wrap justify-between gap-2">
            <div>
              <p className="text-sm font-medium text-slate-900">{l.action.replace(/_/g, " ")}</p>
              <p className="text-xs text-slate-500">
                {l.profiles?.agent_code || l.profiles?.full_name || "Système"}
                {l.entity_type && ` · ${l.entity_type}`}
                {l.details && typeof l.details === "object" && "titre" in l.details ? ` · ${String(l.details.titre)}` : ""}
              </p>
            </div>
            <p className="text-xs text-slate-400">
              {new Date(l.created_at).toLocaleString("fr-FR")}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}
