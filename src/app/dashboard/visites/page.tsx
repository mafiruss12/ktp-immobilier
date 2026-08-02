"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";

type Visite = {
  id: string;
  status: string;
  date_souhaitee: string | null;
  notes_client: string | null;
  created_at: string;
  biens?: { titre: string; adresse: string } | null;
  client?: { full_name: string; email: string } | null;
  agent?: { full_name: string; agent_code: string } | null;
};

const statusLabels: Record<string, string> = {
  DEMANDE: "Demande",
  ASSIGNEE: "Assignée",
  CONFIRMEE: "Confirmée",
  REALISEE: "Réalisée",
  ANNULEE: "Annulée",
};

const statusColors: Record<string, string> = {
  DEMANDE: "bg-orange-100 text-orange-700",
  ASSIGNEE: "bg-blue-100 text-blue-700",
  CONFIRMEE: "bg-violet-100 text-violet-700",
  REALISEE: "bg-emerald-100 text-emerald-700",
  ANNULEE: "bg-slate-100 text-slate-500",
};

export default function VisitesPage() {
  const [visites, setVisites] = useState<Visite[]>([]);
  const [agents, setAgents] = useState<{ id: string; full_name: string; agent_code: string }[]>([]);
  const [role, setRole] = useState("CLIENT");
  const [assigning, setAssigning] = useState<string | null>(null);

  async function load() {
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).single();
    const r = profile?.role || "CLIENT";
    setRole(r);

    let q = supabase
      .from("visites")
      .select("*, biens(titre, adresse), client:profiles!visites_client_id_fkey(full_name, email), agent:profiles!visites_agent_id_fkey(full_name, agent_code)")
      .order("created_at", { ascending: false });

    if (r === "AGENT") q = q.eq("agent_id", user.id);
    if (r === "CLIENT") q = q.eq("client_id", user.id);

    const { data } = await q;
    setVisites((data as unknown as Visite[]) || []);

    if (r === "SUPER_ADMIN") {
      const { data: ag } = await supabase.from("profiles").select("id, full_name, agent_code").eq("role", "AGENT").eq("is_active", true);
      setAgents(ag || []);
    }
  }

  useEffect(() => { load(); }, []);

  async function assignAgent(visiteId: string, agentId: string) {
    setAssigning(visiteId);
    const supabase = createClient();
    await supabase.from("visites").update({ agent_id: agentId, status: "ASSIGNEE" }).eq("id", visiteId);
    // Create conversation
    const { data: v } = await supabase.from("visites").select("client_id, bien_id").eq("id", visiteId).single();
    if (v) {
      await supabase.from("conversations").insert({
        visite_id: visiteId,
        bien_id: v.bien_id,
        client_id: v.client_id,
        agent_id: agentId,
      });
    }
    setAssigning(null);
    load();
  }

  async function updateStatus(id: string, status: string) {
    const supabase = createClient();
    await supabase.from("visites").update({ status }).eq("id", id);
    load();
  }

  return (
    <div>
      <h1 className="text-2xl font-bold text-slate-900 mb-1">Visites</h1>
      <p className="text-slate-500 text-sm mb-6">
        {role === "SUPER_ADMIN" && "Attribution et suivi des demandes de visite"}
        {role === "AGENT" && "Vos missions de visite"}
        {role === "CLIENT" && "Vos demandes de visite"}
      </p>

      <div className="space-y-3">
        {visites.length === 0 && (
          <div className="bg-white rounded-2xl border p-10 text-center text-slate-500">Aucune visite.</div>
        )}
        {visites.map((v) => (
          <div key={v.id} className="bg-white rounded-2xl border border-slate-200 p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h3 className="font-semibold text-slate-900">{v.biens?.titre || "Bien"}</h3>
                <p className="text-sm text-slate-500">{v.biens?.adresse}</p>
                {v.client && role !== "CLIENT" && (
                  <p className="text-sm text-slate-600 mt-1">Client : {v.client.full_name}</p>
                )}
                {v.agent && (
                  <p className="text-sm text-slate-600">Agent : {v.agent.agent_code || v.agent.full_name}</p>
                )}
                {v.notes_client && <p className="text-xs text-slate-400 mt-1 italic">{v.notes_client}</p>}
              </div>
              <span className={`text-xs font-medium px-2.5 py-1 rounded-full ${statusColors[v.status]}`}>
                {statusLabels[v.status] || v.status}
              </span>
            </div>

            {role === "SUPER_ADMIN" && v.status === "DEMANDE" && (
              <div className="mt-4 flex flex-wrap gap-2 items-center">
                <span className="text-sm text-slate-600">Attribuer à :</span>
                {agents.map((a) => (
                  <button
                    key={a.id}
                    disabled={assigning === v.id}
                    onClick={() => assignAgent(v.id, a.id)}
                    className="px-3 py-1.5 rounded-lg bg-blue-50 text-blue-700 text-sm font-medium hover:bg-blue-100 transition"
                  >
                    {a.agent_code || a.full_name}
                  </button>
                ))}
              </div>
            )}

            {role === "AGENT" && ["ASSIGNEE", "CONFIRMEE"].includes(v.status) && (
              <div className="mt-4 flex gap-2">
                {v.status === "ASSIGNEE" && (
                  <button onClick={() => updateStatus(v.id, "CONFIRMEE")}
                    className="px-3 py-1.5 rounded-lg bg-violet-50 text-violet-700 text-sm font-medium hover:bg-violet-100">
                    Confirmer
                  </button>
                )}
                <button onClick={() => updateStatus(v.id, "REALISEE")}
                  className="px-3 py-1.5 rounded-lg bg-emerald-50 text-emerald-700 text-sm font-medium hover:bg-emerald-100">
                    Marquer réalisée
                </button>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
