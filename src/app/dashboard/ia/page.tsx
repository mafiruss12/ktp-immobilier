"use client";

import { useState } from "react";
import { Sparkles, Copy, Check } from "lucide-react";

export default function IAPage() {
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{
    titre: string; description: string; points_forts: string[]; facebook_post: string; whatsapp_post: string;
  } | null>(null);
  const [copied, setCopied] = useState("");
  const [form, setForm] = useState({
    type: "MAISON", sous_type: "STUDIO", transaction: "LOCATION",
    prix: "", adresse: "Anyama-Ebimpé", caracteristiques: "",
  });

  async function generer(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setResult(null);
    const res = await fetch("/api/ia/generer-annonce", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    const data = await res.json();
    setLoading(false);
    if (res.ok) setResult(data);
  }

  function copy(text: string, key: string) {
    navigator.clipboard.writeText(text);
    setCopied(key);
    setTimeout(() => setCopied(""), 2000);
  }

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
          <Sparkles className="w-6 h-6 text-orange-500" /> Assistant IA — Annonces
        </h1>
        <p className="text-slate-500 text-sm mt-1">Génération automatique titres, descriptions, posts Facebook & WhatsApp</p>
      </div>
      <div className="grid lg:grid-cols-2 gap-6">
        <form onSubmit={generer} className="bg-white rounded-2xl border p-6 space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-sm font-medium">Type</label>
              <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}
                className="mt-1 w-full px-3 py-2 rounded-xl border outline-none focus:ring-2 focus:ring-blue-500">
                <option value="MAISON">Maison</option>
                <option value="TERRAIN">Terrain</option>
              </select>
            </div>
            <div>
              <label className="text-sm font-medium">Transaction</label>
              <select value={form.transaction} onChange={(e) => setForm({ ...form, transaction: e.target.value })}
                className="mt-1 w-full px-3 py-2 rounded-xl border outline-none focus:ring-2 focus:ring-blue-500">
                <option value="LOCATION">Location</option>
                <option value="VENTE">Vente</option>
              </select>
            </div>
          </div>
          <div>
            <label className="text-sm font-medium">Sous-type</label>
            <input value={form.sous_type} onChange={(e) => setForm({ ...form, sous_type: e.target.value })}
              className="mt-1 w-full px-3 py-2 rounded-xl border outline-none focus:ring-2 focus:ring-blue-500" />
          </div>
          <div>
            <label className="text-sm font-medium">Prix (FCFA)</label>
            <input required type="number" value={form.prix} onChange={(e) => setForm({ ...form, prix: e.target.value })}
              className="mt-1 w-full px-3 py-2 rounded-xl border outline-none focus:ring-2 focus:ring-blue-500" />
          </div>
          <div>
            <label className="text-sm font-medium">Adresse</label>
            <input value={form.adresse} onChange={(e) => setForm({ ...form, adresse: e.target.value })}
              className="mt-1 w-full px-3 py-2 rounded-xl border outline-none focus:ring-2 focus:ring-blue-500" />
          </div>
          <div>
            <label className="text-sm font-medium">Caractéristiques</label>
            <textarea value={form.caracteristiques} onChange={(e) => setForm({ ...form, caracteristiques: e.target.value })} rows={3}
              className="mt-1 w-full px-3 py-2 rounded-xl border outline-none focus:ring-2 focus:ring-blue-500 resize-none"
              placeholder="2 chambres, salon, eau, électricité..." />
          </div>
          <button type="submit" disabled={loading}
            className="w-full py-3 rounded-xl bg-gradient-to-r from-orange-500 to-orange-600 text-white font-semibold disabled:opacity-50 flex items-center justify-center gap-2">
            <Sparkles className="w-4 h-4" /> {loading ? "Génération..." : "Générer l'annonce"}
          </button>
        </form>
        <div className="space-y-4">
          {!result && <div className="bg-white rounded-2xl border p-10 text-center text-slate-400">Les textes générés apparaîtront ici</div>}
          {result && (
            <>
              {[
                { key: "titre", label: "Titre", value: result.titre },
                { key: "description", label: "Description", value: result.description },
                { key: "facebook", label: "Post Facebook", value: result.facebook_post },
                { key: "whatsapp", label: "Message WhatsApp", value: result.whatsapp_post },
              ].map((item) => (
                <div key={item.key} className="bg-white rounded-2xl border p-4">
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="text-sm font-semibold text-slate-700">{item.label}</h3>
                    <button type="button" onClick={() => copy(item.value, item.key)} className="text-xs flex items-center gap-1 text-blue-600">
                      {copied === item.key ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                      {copied === item.key ? "Copié" : "Copier"}
                    </button>
                  </div>
                  <p className="text-sm text-slate-600 whitespace-pre-wrap">{item.value}</p>
                </div>
              ))}
              <div className="bg-white rounded-2xl border p-4">
                <h3 className="text-sm font-semibold text-slate-700 mb-2">Points forts</h3>
                <ul className="list-disc list-inside text-sm text-slate-600 space-y-1">
                  {result.points_forts.map((p, i) => <li key={i}>{p}</li>)}
                </ul>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
