"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { BarChart3, ChevronRight } from "lucide-react";

export default function StatsPage() {
  const [stats, setStats] = useState({
    totalBiens: 0, publies: 0, loues: 0, vendus: 0,
    enAttente: 0, visites: 0, visitesRealisees: 0,
    agents: 0, proprietaires: 0, clients: 0,
  });
  const [byAgent, setByAgent] = useState<{ name: string; biens: number }[]>([]);
  const [loading, setLoading] = useState(true);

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

      const map = new Map<string, { name: string; biens: number }>();
      for (const b of biens.data || []) {
        const p = b.profiles as unknown as { full_name: string; agent_code: string } | null;
        const key = b.agent_id as string;
        const name = p?.agent_code || p?.full_name || "Inconnu";
        const cur = map.get(key) || { name, biens: 0 };
        cur.biens++;
        map.set(key, cur);
      }
      setByAgent(Array.from(map.values()).sort((a, b) => b.biens - a.biens));
      setLoading(false);
    }
    load();
  }, []);

  const cards = [
    { label: "Total biens", value: stats.totalBiens, color: "text-blue-600", href: "/dashboard/biens" },
    { label: "Publiés", value: stats.publies, color: "text-emerald-600", href: "/dashboard/biens" },
    { label: "En attente", value: stats.enAttente, color: "text-orange-600", href: "/dashboard/annonces" },
    { label: "Loués", value: stats.loues, color: "text-violet-600", href: "/dashboard/biens" },
    { label: "Vendus", value: stats.vendus, color: "text-pink-600", href: "/dashboard/biens" },
    { label: "Visites totales", value: stats.visites, color: "text-cyan-600", href: "/dashboard/visites" },
    { label: "Visites réalisées", value: stats.visitesRealisees, color: "text-teal-600", href: "/dashboard/visites" },
    { label: "Agents", value: stats.agents, color: "text-indigo-600", href: "/dashboard/agents" },
    { label: "Propriétaires", value: stats.proprietaires, color: "text-slate-700", href: "/dashboard/proprietaires" },
    { label: "Clients", value: stats.clients, color: "text-slate-700", href: "/dashboard/agents" },
  ];

  return (
    <div>
      <h1 className="text-2xl font-bold text-slate-900 mb-1 flex items-center gap-2">
        <BarChart3 className="w-6 h-6" /> Statistiques avancées
      </h1>
      <p className="text-slate-500 text-sm mb-6">
        Vue globale de la plateforme KTP Immobilier
        <span className="block text-xs mt-1 text-slate-400">Appuyez sur une carte pour ouvrir la section</span>
      </p>

      {loading ? (
        <div className="text-center text-slate-400 py-12">Chargement...</div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 mb-10">
          {cards.map((c) => (
            <Link
              key={c.label}
              href={c.href}
              className="bg-white rounded-2xl border border-slate-200 p-4 active:scale-[0.98] hover:shadow-md hover:border-blue-300 transition group"
            >
              <div className="flex items-start justify-between">
                <p className="text-xs text-slate-500">{c.label}</p>
                <ChevronRight className="w-4 h-4 text-slate-300 group-hover:text-blue-500 transition" />
              </div>
              <p className={`text-2xl font-bold mt-1 ${c.color}`}>{c.value}</p>
            </Link>
          ))}
        </div>
      )}

      <div className="bg-white rounded-2xl border p-6 mb-6">
        <h2 className="font-semibold text-slate-900 mb-4">Performance par agent (nombre de biens)</h2>
        {byAgent.length === 0 ? (
          <p className="text-sm text-slate-500">Aucune donnée — les agents apparaîtront ici dès qu&apos;ils ajouteront des biens.</p>
        ) : (
          <div className="space-y-3">
            {byAgent.map((a) => (
              <div key={a.name} className="flex items-center gap-3">
                <span className="text-sm font-medium w-28 truncate">{a.name}</span>
                <div className="flex-1 h-3 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-blue-600 rounded-full transition-all"
                    style={{ width: `${Math.min(100, (a.biens / Math.max(...byAgent.map((x) => x.biens), 1)) * 100)}%` }}
                  />
                </div>
                <span className="text-sm font-bold text-slate-700 w-8 text-right">{a.biens}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Raccourcis actions */}
      <div className="bg-white rounded-2xl border p-6">
        <h2 className="font-semibold text-slate-900 mb-4">Accès rapides</h2>
        <div className="grid grid-cols-2 gap-3">
          {[
            { href: "/dashboard/biens", label: "Gérer les biens" },
            { href: "/dashboard/annonces", label: "Valider annonces" },
            { href: "/dashboard/visites", label: "Attribuer visites" },
            { href: "/dashboard/agents", label: "Gérer agents" },
            { href: "/dashboard/proprietaires", label: "CRM Propriétaires" },
            { href: "/dashboard/ia", label: "Assistant IA" },
            { href: "/dashboard/finances", label: "Finances" },
            { href: "/dashboard/messages", label: "Messagerie" },
          ].map((a) => (
            <Link
              key={a.href}
              href={a.href}
              className="px-4 py-3 rounded-xl border border-slate-200 text-sm font-medium text-slate-700 hover:bg-blue-50 hover:border-blue-300 hover:text-blue-700 transition text-center active:scale-[0.98]"
            >
              {a.label}
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
