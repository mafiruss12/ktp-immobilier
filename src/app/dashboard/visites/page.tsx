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
  DEMANDE: "Demande", ASSIGNEE: "Assignée", CONFIRMEE: "Confirmée",
  REALISEE: "Réalisée", ANNULEE: "Annulée",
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
  const [reportFor, setReportFor] = useState<string | null>(null);
  const [report, setReport] = useState({ presence_client: true, observations: "", conclusion: "" });
  const [savingReport, setSavingReport] = useState(false);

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
    const { data: v } = await supabase.from("visites").select("client_id, bien_id").eq("id", visiteId).single();
    if (v) {
      await supabase.from("conversations").insert({
        visite_id: visiteId, bien_id: v.bien_id, client_id: v.client_id, agent_id: agentId,
      });
      // notify agent
      await supabase.from("notifications").insert({
        user_id: agentId,
        title: "Nouvelle visite assignée",
        body: "Une visite vous a été attribuée.",
        type: "visite",
        link: "/dashboard/visites",
      });
    }
    const { data: { user } } = await supabase.auth.getUser();
    await supabase.from("journal_activites").insert({
      user_id: user?.id, action: "VISITE_ASSIGNEE", entity_type: "visite", entity_id: visiteId,
    });
    setAssigning(null);
    load();
  }

  async function updateStatus(id: string, status: string) {
    const supabase = createClient();
    await supabase.from("visites").update({ status }).eq("id", id);
    load();
  }

  async function saveReport(visiteId: string) {
    setSavingReport(true);
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();
    await supabase.from("rapports_visites").upsert({
      visite_id: visiteId,
      date_visite: new Date().toISOString(),
      presence_client: report.presence_client,
      observations: report.observations || null,
      conclusion: report.conclusion || null,
      created_by: user?.id,
    }, { onConflict: "visite_id" });
    await supabase.from("visites").update({ status: "REALISEE" }).eq("id", visiteId);
    await supabase.from("journal_activites").insert({
      user_id: user?.id, action: "RAPPORT_VISITE", entity_type: "visite", entity_id: visiteId,
      details: { conclusion: report.conclusion },
    });
    setSavingReport(false);
    setReportFor(null);
    setReport({ presence_client: true, observations: "", conclusion: "" });
    load();
  }

  return (
    <div>
      <h1 className="text-2xl font-bold text-slate-900 mb-1">Visites</h1>
      <p className="text-slate-500 text-sm mb-6">
        {role === "SUPER_ADMIN" && "Attribution, suivi et rapports"}
        {role === "AGENT" && "Vos missions + rapport de visite"}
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
                {v.client && role !== "CLIENT" && <p className="text-sm text-slate-600 mt-1">Client : {v.client.full_name}</p>}
                {v.agent && <p className="text-sm text-slate-600">Agent : {v.agent.agent_code || v.agent.full_name}</p>}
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
                  <button key={a.id} disabled={assigning === v.id} onClick={() => assignAgent(v.id, a.id)}
                    className="px-3 py-1.5 rounded-lg bg-blue-50 text-blue-700 text-sm font-medium hover:bg-blue-100">
                    {a.agent_code || a.full_name}
                  </button>
                ))}
              </div>
            )}

            {role === "AGENT" && ["ASSIGNEE", "CONFIRMEE"].includes(v.status) && (
              <div className="mt-4 flex flex-wrap gap-2">
                {v.status === "ASSIGNEE" && (
                  <button onClick={() => updateStatus(v.id, "CONFIRMEE")}
                    className="px-3 py-1.5 rounded-lg bg-violet-50 text-violet-700 text-sm font-medium">Confirmer</button>
                )}
                <button onClick={() => setReportFor(reportFor === v.id ? null : v.id)}
                  className="px-3 py-1.5 rounded-lg bg-emerald-50 text-emerald-700 text-sm font-medium">
                  Rapport de visite
                </button>
              </div>
            )}

            {reportFor === v.id && (
              <div className="mt-4 border-t pt-4 space-y-3">
                <h4 className="font-medium text-sm">Rapport de visite structuré</h4>
                <label className="flex items-center gap-2 text-sm">
                  <input type="checkbox" checked={report.presence_client}
                    onChange={(e) => setReport({ ...report, presence_client: e.target.checked })} />
                  Client présent
                </label>
                <textarea placeholder="Observations..." value={report.observations}
                  onChange={(e) => setReport({ ...report, observations: e.target.value })} rows={3}
                  className="w-full px-3 py-2 rounded-xl border text-sm outline-none focus:ring-2 focus:ring-blue-500" />
                <textarea placeholder="Conclusion..." value={report.conclusion}
                  onChange={(e) => setReport({ ...report, conclusion: e.target.value })} rows={2}
                  className="w-full px-3 py-2 rounded-xl border text-sm outline-none focus:ring-2 focus:ring-blue-500" />
                <button type="button" disabled={savingReport} onClick={() => saveReport(v.id)}
                  className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-sm font-medium hover:bg-emerald-700 disabled:opacity-50">
                  {savingReport ? "Enregistrement..." : "Enregistrer le rapport"}
                </button>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
