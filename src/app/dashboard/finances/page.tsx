"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { formatPrice } from "@/lib/utils";
import { Plus, Wallet } from "lucide-react";

type Tx = {
  id: string;
  type: string;
  montant: number;
  description: string | null;
  date_transaction: string;
  created_at: string;
};

type Commission = {
  id: string;
  montant: number;
  pourcentage: number | null;
  statut: string;
  agent_id: string;
  profiles?: { full_name: string; agent_code: string } | null;
};

export default function FinancesPage() {
  const [txs, setTxs] = useState<Tx[]>([]);
  const [commissions, setCommissions] = useState<Commission[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({ type: "LOYER", montant: "", description: "", date_transaction: new Date().toISOString().slice(0, 10) });

  async function load() {
    const supabase = createClient();
    const [{ data: t }, { data: c }] = await Promise.all([
      supabase.from("transactions").select("*").order("date_transaction", { ascending: false }).limit(50),
      supabase.from("commissions").select("*, profiles:agent_id(full_name, agent_code)").order("created_at", { ascending: false }).limit(30),
    ]);
    setTxs(t || []);
    setCommissions((c as unknown as Commission[]) || []);
  }

  useEffect(() => { load(); }, []);

  function exportCSV() {
    const rows = [["Type", "Montant", "Description", "Date"]];
    txs.forEach((t) => rows.push([t.type, String(t.montant), t.description || "", t.date_transaction]));
    const csv = rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `ktp-transactions-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
  }


  const revenus = txs.filter((t) => ["LOYER", "VENTE", "DEPOT"].includes(t.type)).reduce((s, t) => s + Number(t.montant), 0);
  const commissionsDue = commissions.filter((c) => c.statut === "EN_ATTENTE").reduce((s, c) => s + Number(c.montant), 0);
  const commissionsPayees = commissions.filter((c) => c.statut === "PAYE").reduce((s, c) => s + Number(c.montant), 0);

  async function addTx(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();
    await supabase.from("transactions").insert({
      type: form.type,
      montant: Number(form.montant),
      description: form.description || null,
      date_transaction: form.date_transaction,
      created_by: user?.id,
    });
    setLoading(false);
    setShowForm(false);
    setForm({ type: "LOYER", montant: "", description: "", date_transaction: new Date().toISOString().slice(0, 10) });
    load();
  }

  async function payCommission(id: string) {
    const supabase = createClient();
    await supabase.from("commissions").update({ statut: "PAYE", date_paiement: new Date().toISOString().slice(0, 10) }).eq("id", id);
    load();
  }

  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
            <Wallet className="w-6 h-6" /> Finances
          </h1>
          <p className="text-slate-500 text-sm">Loyers, ventes, dépôts, commissions agents</p>
        </div>
        <div className="flex gap-2">
          <button type="button" onClick={exportCSV}
            className="px-4 py-2.5 rounded-xl border border-slate-200 text-sm font-medium text-slate-700 hover:bg-slate-50">
            Export Excel/CSV
          </button>
          <button type="button" onClick={() => setShowForm(!showForm)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-medium hover:bg-blue-700">
            <Plus className="w-4 h-4" /> Nouvelle transaction
          </button>
        </div>
      </div>

      <div className="grid sm:grid-cols-3 gap-4 mb-8">
        <div className="bg-white rounded-2xl border p-5">
          <p className="text-sm text-slate-500">Revenus enregistrés</p>
          <p className="text-2xl font-bold text-emerald-600 mt-1">{formatPrice(revenus)}</p>
        </div>
        <div className="bg-white rounded-2xl border p-5">
          <p className="text-sm text-slate-500">Commissions à payer</p>
          <p className="text-2xl font-bold text-orange-600 mt-1">{formatPrice(commissionsDue)}</p>
        </div>
        <div className="bg-white rounded-2xl border p-5">
          <p className="text-sm text-slate-500">Commissions payées</p>
          <p className="text-2xl font-bold text-slate-900 mt-1">{formatPrice(commissionsPayees)}</p>
        </div>
      </div>

      {showForm && (
        <form onSubmit={addTx} className="bg-white rounded-2xl border p-6 mb-6 space-y-4 max-w-lg">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-sm font-medium">Type</label>
              <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}
                className="mt-1 w-full px-3 py-2 rounded-xl border outline-none focus:ring-2 focus:ring-blue-500">
                <option value="LOYER">Loyer</option>
                <option value="VENTE">Vente</option>
                <option value="DEPOT">Dépôt</option>
                <option value="COMMISSION">Commission</option>
                <option value="MARKETING">Marketing</option>
                <option value="DEPLACEMENT">Déplacement</option>
                <option value="FONCTIONNEMENT">Fonctionnement</option>
              </select>
            </div>
            <div>
              <label className="text-sm font-medium">Montant (FCFA)</label>
              <input required type="number" value={form.montant} onChange={(e) => setForm({ ...form, montant: e.target.value })}
                className="mt-1 w-full px-3 py-2 rounded-xl border outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
          </div>
          <div>
            <label className="text-sm font-medium">Date</label>
            <input type="date" value={form.date_transaction} onChange={(e) => setForm({ ...form, date_transaction: e.target.value })}
              className="mt-1 w-full px-3 py-2 rounded-xl border outline-none focus:ring-2 focus:ring-blue-500" />
          </div>
          <div>
            <label className="text-sm font-medium">Description</label>
            <input value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="mt-1 w-full px-3 py-2 rounded-xl border outline-none focus:ring-2 focus:ring-blue-500" />
          </div>
          <button type="submit" disabled={loading} className="px-6 py-2.5 rounded-xl bg-orange-500 text-white font-medium hover:bg-orange-600 disabled:opacity-50">
            {loading ? "..." : "Enregistrer"}
          </button>
        </form>
      )}

      <div className="grid lg:grid-cols-2 gap-6">
        <div>
          <h2 className="font-semibold text-slate-900 mb-3">Transactions récentes</h2>
          <div className="space-y-2">
            {txs.length === 0 && <div className="bg-white rounded-xl border p-6 text-center text-slate-500 text-sm">Aucune transaction</div>}
            {txs.map((t) => (
              <div key={t.id} className="bg-white rounded-xl border p-4 flex justify-between items-center">
                <div>
                  <p className="text-sm font-medium">{t.type}</p>
                  <p className="text-xs text-slate-500">{t.description || t.date_transaction}</p>
                </div>
                <p className={`font-semibold text-sm ${["MARKETING","DEPLACEMENT","FONCTIONNEMENT","COMMISSION"].includes(t.type) ? "text-red-600" : "text-emerald-600"}`}>
                  {formatPrice(Number(t.montant))}
                </p>
              </div>
            ))}
          </div>
        </div>
        <div>
          <h2 className="font-semibold text-slate-900 mb-3">Commissions agents</h2>
          <div className="space-y-2">
            {commissions.length === 0 && <div className="bg-white rounded-xl border p-6 text-center text-slate-500 text-sm">Aucune commission</div>}
            {commissions.map((c) => (
              <div key={c.id} className="bg-white rounded-xl border p-4 flex justify-between items-center gap-3">
                <div>
                  <p className="text-sm font-medium">{c.profiles?.agent_code || c.profiles?.full_name || "Agent"}</p>
                  <p className="text-xs text-slate-500">{c.pourcentage ? `${c.pourcentage}%` : ""} · {c.statut}</p>
                </div>
                <div className="text-right">
                  <p className="font-semibold text-sm">{formatPrice(Number(c.montant))}</p>
                  {c.statut === "EN_ATTENTE" && (
                    <button type="button" onClick={() => payCommission(c.id)} className="text-xs text-blue-600 hover:underline mt-1">
                      Marquer payé
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
