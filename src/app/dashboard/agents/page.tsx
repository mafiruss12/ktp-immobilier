"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Plus, Copy, Check } from "lucide-react";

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
  const [success, setSuccess] = useState("");
  const [copied, setCopied] = useState(false);
  const [form, setForm] = useState({ email: "", password: "", full_name: "", agent_code: "", phone: "" });

  async function load() {
    const supabase = createClient();
    const { data } = await supabase
      .from("profiles")
      .select("*")
      .eq("role", "AGENT")
      .order("created_at", { ascending: false });
    setAgents(data || []);
  }

  useEffect(() => { load(); }, []);

  async function createAgent(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSuccess("");
    setLoading(true);

    const res = await fetch("/api/agents", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    const json = await res.json();
    setLoading(false);

    if (!res.ok) {
      setError(json.error || "Erreur lors de la création");
      return;
    }

    setSuccess(
      `Agent ${json.agent_code} créé avec succès !\nEmail : ${json.email}\nMot de passe : ${form.password}\n\nCommuniquez ces identifiants à l'agent.`
    );
    setShowForm(false);
    setForm({ email: "", password: "", full_name: "", agent_code: "", phone: "" });
    load();
  }

  async function toggleActive(id: string, current: boolean) {
    const supabase = createClient();
    await supabase.from("profiles").update({ is_active: !current }).eq("id", id);
    load();
  }

  function copySuccess() {
    navigator.clipboard.writeText(success);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Agents KTP</h1>
          <p className="text-slate-500 text-sm">Création et gestion des comptes agents terrain</p>
        </div>
        <button
          type="button"
          onClick={() => { setShowForm(!showForm); setError(""); setSuccess(""); }}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-medium hover:bg-blue-700"
        >
          <Plus className="w-4 h-4" /> Nouvel agent
        </button>
      </div>

      {success && (
        <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-5 mb-6">
          <div className="flex items-start justify-between gap-3">
            <pre className="text-sm text-emerald-800 whitespace-pre-wrap font-sans">{success}</pre>
            <button type="button" onClick={copySuccess} className="shrink-0 p-2 rounded-lg hover:bg-emerald-100 text-emerald-700">
              {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
            </button>
          </div>
        </div>
      )}

      {showForm && (
        <form onSubmit={createAgent} className="bg-white rounded-2xl border p-6 mb-6 space-y-4 max-w-lg">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-sm font-medium text-slate-700">Nom complet *</label>
              <input required value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                className="mt-1 w-full px-3 py-2 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-blue-500" placeholder="Kouassi Jean" />
            </div>
            <div>
              <label className="text-sm font-medium text-slate-700">Code agent *</label>
              <input required value={form.agent_code} onChange={(e) => setForm({ ...form, agent_code: e.target.value.toUpperCase() })}
                placeholder="KTPAG02" className="mt-1 w-full px-3 py-2 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
          </div>
          <div>
            <label className="text-sm font-medium text-slate-700">Email *</label>
            <input required type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="mt-1 w-full px-3 py-2 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-blue-500" placeholder="agent@email.com" />
          </div>
          <div>
            <label className="text-sm font-medium text-slate-700">Mot de passe *</label>
            <input required type="password" minLength={6} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })}
              className="mt-1 w-full px-3 py-2 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-blue-500" placeholder="Min. 6 caractères" />
          </div>
          <div>
            <label className="text-sm font-medium text-slate-700">Téléphone</label>
            <input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })}
              className="mt-1 w-full px-3 py-2 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-blue-500" placeholder="+225 07..." />
          </div>
          {error && <div className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-xl px-4 py-3">{error}</div>}
          <button type="submit" disabled={loading}
            className="px-6 py-2.5 rounded-xl bg-orange-500 text-white font-medium hover:bg-orange-600 disabled:opacity-50">
            {loading ? "Création en cours..." : "Créer l'agent"}
          </button>
        </form>
      )}

      <div className="space-y-3">
        {agents.length === 0 && (
          <div className="bg-white rounded-2xl border p-10 text-center text-slate-500">
            Aucun agent. Créez le premier (ex. KTPAG01).
          </div>
        )}
        {agents.map((a) => (
          <div key={a.id} className="bg-white rounded-2xl border border-slate-200 p-5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="font-semibold text-slate-900">{a.full_name}</p>
              <p className="text-sm text-slate-500">
                <span className="font-mono text-blue-600">{a.agent_code}</span> · {a.email}
                {a.phone && ` · ${a.phone}`}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => toggleActive(a.id, a.is_active)}
                className={`text-xs font-medium px-3 py-1.5 rounded-full transition ${
                  a.is_active ? "bg-emerald-100 text-emerald-700 hover:bg-emerald-200" : "bg-slate-100 text-slate-500 hover:bg-slate-200"
                }`}
              >
                {a.is_active ? "Actif" : "Inactif"}
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
