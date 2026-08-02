"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Plus } from "lucide-react";

type Agent = {
  id: string;
  full_name: string;
  email: string;
  agent_code: string | null;
  phone: string | null;
  is_active: boolean;
};

export default function AgentsPage() {
  const [agents, setAgents] = useState<Agent[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState({ email: "", password: "", full_name: "", agent_code: "", phone: "" });

  async function load() {
    const supabase = createClient();
    const { data } = await supabase.from("profiles").select("*").eq("role", "AGENT").order("created_at", { ascending: false });
    setAgents(data || []);
  }

  useEffect(() => { load(); }, []);

  async function createAgent(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);

    // Call our API route to create agent with admin rights
    const res = await fetch("/api/agents", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    const json = await res.json();
    setLoading(false);
    if (!res.ok) {
      setError(json.error || "Erreur");
      return;
    }
    setShowForm(false);
    setForm({ email: "", password: "", full_name: "", agent_code: "", phone: "" });
    load();
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Agents KTP</h1>
          <p className="text-slate-500 text-sm">Création et gestion des comptes agents</p>
        </div>
        <button onClick={() => setShowForm(!showForm)}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-medium hover:bg-blue-700">
          <Plus className="w-4 h-4" /> Nouvel agent
        </button>
      </div>

      {showForm && (
        <form onSubmit={createAgent} className="bg-white rounded-2xl border p-6 mb-6 space-y-4 max-w-lg">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-sm font-medium">Nom complet *</label>
              <input required value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                className="mt-1 w-full px-3 py-2 rounded-xl border outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
            <div>
              <label className="text-sm font-medium">Code agent *</label>
              <input required value={form.agent_code} onChange={(e) => setForm({ ...form, agent_code: e.target.value.toUpperCase() })}
                placeholder="KTPAG01" className="mt-1 w-full px-3 py-2 rounded-xl border outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
          </div>
          <div>
            <label className="text-sm font-medium">Email *</label>
            <input required type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="mt-1 w-full px-3 py-2 rounded-xl border outline-none focus:ring-2 focus:ring-blue-500" />
          </div>
          <div>
            <label className="text-sm font-medium">Mot de passe *</label>
            <input required type="password" minLength={6} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })}
              className="mt-1 w-full px-3 py-2 rounded-xl border outline-none focus:ring-2 focus:ring-blue-500" />
          </div>
          <div>
            <label className="text-sm font-medium">Téléphone</label>
            <input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })}
              className="mt-1 w-full px-3 py-2 rounded-xl border outline-none focus:ring-2 focus:ring-blue-500" />
          </div>
          {error && <p className="text-sm text-red-600">{error}</p>}
          <button type="submit" disabled={loading}
            className="px-6 py-2.5 rounded-xl bg-orange-500 text-white font-medium hover:bg-orange-600 disabled:opacity-50">
            {loading ? "Création..." : "Créer l'agent"}
          </button>
        </form>
      )}

      <div className="space-y-3">
        {agents.length === 0 && <div className="bg-white rounded-2xl border p-10 text-center text-slate-500">Aucun agent.</div>}
        {agents.map((a) => (
          <div key={a.id} className="bg-white rounded-2xl border p-5 flex items-center justify-between">
            <div>
              <p className="font-semibold">{a.full_name}</p>
              <p className="text-sm text-slate-500">{a.agent_code} · {a.email}</p>
            </div>
            <span className={`text-xs font-medium px-2.5 py-1 rounded-full ${a.is_active ? "bg-emerald-100 text-emerald-700" : "bg-slate-100 text-slate-500"}`}>
              {a.is_active ? "Actif" : "Inactif"}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
