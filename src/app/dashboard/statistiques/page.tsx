"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { BarChart3 } from "lucide-react";

export default function StatsPage() {
  const [stats, setStats] = useState({
    totalBiens: 0, publies: 0, loues: 0, vendus: 0,
    enAttente: 0, visites: 0, visitesRealisees: 0,
    agents: 0, proprietaires: 0, clients: 0,
  });
  const [byAgent, setByAgent] = useState<{ name: string; biens: number }[]>([]);

  useEffect(() => {
    async function load() {
      const supabase = createClient();
      const [
        totalBiens, publies, loues, vendus, enAttente,
        visites, visitesRealisees, agents, proprietaires, clients, biens
      ] = await Promise.all([
        supabase.from("biens").select("id", { count: "exact", head: true }),
        supabase.from("biens").select("id", { count: "exact", head: true }).eq("status", "PUBLIE"),
        supabase.from("biens").select("id", { count: "exact", head: true }).eq("status", "LOUE"),
        supabase.from("biens").select("id", { count: "exact", head: true }).eq("status", "VENDU"),
        supabase.from("biens").select("id", { count: "exact", head: true }).eq("status", "EN_ATTENTE"),
        supabase.from("visites").select("id", { count: "exact", head: true }),
        supabase.from("visites").select("id", { count: "exact", head: true }).eq("status", "REALISEE"),
        supabase.from("profiles").select("id", { count: "exact", head: true }).eq("role", "AGENT"),
        supabase.from("proprietaires").select("id", { count: "exact", head: true }),
        supabase.from("profiles").select("id", { count: "exact", head: true }).eq("role", "CLIENT"),
        supabase.from("biens").select("agent_id, profiles:agent_id(full_name, agent_code)"),
      ]);

      setStats({
        totalBiens: totalBiens.count || 0,
        publies: publies.count || 0,
        loues: loues.count || 0,
        vendus: vendus.count || 0,
        enAttente: enAttente.count || 0,
        visites: visites.count || 0,
        visitesRealisees: visitesRealisees.count || 0,
        agents: agents.count || 0,
        proprietaires: proprietaires.count || 0,
        clients: clients.count || 0,
      });

      // Group by agent
      const map = new Map<string, { name: string; biens: number }>();
      for (const b of biens.data || []) {
        const p = b.profiles as unknown as { full_name: string; agent_code: string } | null;
        const key = b.agent_id;
        const name = p?.agent_code || p?.full_name || "Inconnu";
        const cur = map.get(key) || { name, biens: 0 };
        cur.biens++;
        map.set(key, cur);
      }
      setByAgent(Array.from(map.values()).sort((a, b) => b.biens - a.biens));
    }
    load();
  }, []);

  const cards = [
    { label: "Total biens", value: stats.totalBiens, color: "text-blue-600" },
    { label: "Publiés", value: stats.publies, color: "text-emerald-600" },
    { label: "En attente", value: stats.enAttente, color: "text-orange-600" },
    { label: "Loués", value: stats.loues, color: "text-violet-600" },
    { label: "Vendus", value: stats.vendus, color: "text-pink-600" },
    { label: "Visites totales", value: stats.visites, color: "text-cyan-600" },
    { label: "Visites réalisées", value: stats.visitesRealisees, color: "text-teal-600" },
    { label: "Agents", value: stats.agents, color: "text-indigo-600" },
    { label: "Propriétaires", value: stats.proprietaires, color: "text-slate-700" },
    { label: "Clients", value: stats.clients, color: "text-slate-700" },
  ];

  return (
    <div>
      <h1 className="text-2xl font-bold text-slate-900 mb-1 flex items-center gap-2">
        <BarChart3 className="w-6 h-6" /> Statistiques avancées
      </h1>
      <p className="text-slate-500 text-sm mb-8">Vue globale de la plateforme KTP Immobilier</p>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4 mb-10">
        {cards.map((c) => (
          <div key={c.label} className="bg-white rounded-2xl border p-4">
            <p className="text-xs text-slate-500">{c.label}</p>
            <p className={`text-2xl font-bold mt-1 ${c.color}`}>{c.value}</p>
          </div>
        ))}
      </div>

      <div className="bg-white rounded-2xl border p-6">
        <h2 className="font-semibold text-slate-900 mb-4">Performance par agent (nombre de biens)</h2>
        {byAgent.length === 0 ? (
          <p className="text-sm text-slate-500">Aucune donnée</p>
        ) : (
          <div className="space-y-3">
            {byAgent.map((a) => (
              <div key={a.name} className="flex items-center gap-3">
                <span className="text-sm font-medium w-28 truncate">{a.name}</span>
                <div className="flex-1 h-3 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-blue-600 rounded-full transition-all"
                    style={{ width: `${Math.min(100, (a.biens / Math.max(...byAgent.map((x) => x.biens))) * 100)}%` }}
                  />
                </div>
                <span className="text-sm font-bold text-slate-700 w-8 text-right">{a.biens}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
