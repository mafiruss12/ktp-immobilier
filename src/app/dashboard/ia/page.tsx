"use client";

import { useState } from "react";
import Link from "next/link";
import { Sparkles, Copy, Check, Zap, FileText, Share2, Calendar, MessageCircle } from "lucide-react";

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

  const autoTasks = [
    {
      icon: FileText,
      title: "Rédaction d'annonces",
      desc: "Titre + description + points forts générés en 1 clic",
      status: "Actif",
    },
    {
      icon: Share2,
      title: "Posts Facebook / WhatsApp",
      desc: "Textes prêts à publier pour chaque bien",
      status: "Actif",
    },
    {
      icon: MessageCircle,
      title: "Templates messages",
      desc: "Visite confirmée, bien loué, rappel…",
      status: "Actif",
      href: "/dashboard/templates",
    },
    {
      icon: Calendar,
      title: "Suggestions de tournée",
      desc: "Ordre optimisé des biens sur la carte GPS",
      status: "Actif",
      href: "/dashboard/carte",
    },
    {
      icon: Zap,
      title: "Publication auto réseaux",
      desc: "Dès que les tokens Facebook sont configurés",
      status: "En attente tokens",
      href: "/dashboard/reseaux-sociaux",
    },
  ];

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
          <Sparkles className="w-6 h-6 text-orange-500" /> Assistant IA
        </h1>
        <p className="text-slate-500 text-sm mt-1">
          Tâches automatiques + génération d&apos;annonces et posts sociaux
        </p>
      </div>

      {/* Automatisations */}
      <div className="mb-8">
        <h2 className="font-semibold text-slate-900 mb-3 flex items-center gap-2">
          <Zap className="w-4 h-4 text-orange-500" /> Automatisations IA
        </h2>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {autoTasks.map((t) => {
            const Icon = t.icon;
            const content = (
              <div className="bg-white rounded-2xl border p-4 h-full hover:border-orange-300 hover:shadow-sm transition">
                <div className="flex items-start justify-between gap-2">
                  <Icon className="w-5 h-5 text-blue-600 shrink-0" />
                  <span className={`text-[10px] font-medium px-2 py-0.5 rounded-full ${
                    t.status === "Actif" ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"
                  }`}>
                    {t.status}
                  </span>
                </div>
                <p className="font-medium text-sm mt-2 text-slate-900">{t.title}</p>
                <p className="text-xs text-slate-500 mt-1">{t.desc}</p>
              </div>
            );
            return t.href ? (
              <Link key={t.title} href={t.href}>{content}</Link>
            ) : (
              <div key={t.title}>{content}</div>
            );
          })}
        </div>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <form onSubmit={generer} className="bg-white rounded-2xl border p-6 space-y-4">
          <h2 className="font-semibold">Générer une annonce</h2>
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
              className="mt-1 w-full px-3 py-2 rounded-xl border outline-none focus:ring-2 focus:ring-blue-500" placeholder="STUDIO, 2_PIECES..." />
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
            <textarea value={form.caracteristiques} onChange={(e) => setForm({ ...form, caracteristiques: e.target.value })}
              rows={3} placeholder="eau, électricité, carrelé, proche école..."
              className="mt-1 w-full px-3 py-2 rounded-xl border outline-none focus:ring-2 focus:ring-blue-500 resize-none" />
          </div>
          <button type="submit" disabled={loading}
            className="w-full py-3 rounded-xl bg-orange-500 text-white font-medium hover:bg-orange-600 disabled:opacity-50">
            {loading ? "Génération..." : "Générer avec l'IA"}
          </button>
        </form>

        <div className="space-y-4">
          {!result && !loading && (
            <div className="bg-slate-50 rounded-2xl border border-dashed p-10 text-center text-slate-400 text-sm">
              Le résultat de la génération apparaîtra ici
            </div>
          )}
          {loading && (
            <div className="bg-white rounded-2xl border p-10 text-center text-slate-500 animate-pulse">
              L&apos;IA rédige l&apos;annonce...
            </div>
          )}
          {result && (
            <>
              <div className="bg-white rounded-2xl border p-5">
                <div className="flex justify-between items-start mb-2">
                  <h3 className="font-semibold text-sm text-slate-500">Titre</h3>
                  <button type="button" onClick={() => copy(result.titre, "titre")} className="text-xs text-blue-600 flex items-center gap-1">
                    {copied === "titre" ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />} Copier
                  </button>
                </div>
                <p className="font-medium text-slate-900">{result.titre}</p>
              </div>
              <div className="bg-white rounded-2xl border p-5">
                <div className="flex justify-between items-start mb-2">
                  <h3 className="font-semibold text-sm text-slate-500">Description</h3>
                  <button type="button" onClick={() => copy(result.description, "desc")} className="text-xs text-blue-600 flex items-center gap-1">
                    {copied === "desc" ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />} Copier
                  </button>
                </div>
                <p className="text-sm text-slate-700 whitespace-pre-wrap">{result.description}</p>
                {result.points_forts?.length > 0 && (
                  <ul className="mt-3 space-y-1">
                    {result.points_forts.map((p, i) => (
                      <li key={i} className="text-sm text-emerald-700">✓ {p}</li>
                    ))}
                  </ul>
                )}
              </div>
              <div className="bg-white rounded-2xl border p-5">
                <div className="flex justify-between items-start mb-2">
                  <h3 className="font-semibold text-sm text-slate-500">Post Facebook</h3>
                  <button type="button" onClick={() => copy(result.facebook_post, "fb")} className="text-xs text-blue-600 flex items-center gap-1">
                    {copied === "fb" ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />} Copier
                  </button>
                </div>
                <pre className="text-sm text-slate-700 whitespace-pre-wrap font-sans">{result.facebook_post}</pre>
              </div>
              <div className="bg-white rounded-2xl border p-5">
                <div className="flex justify-between items-start mb-2">
                  <h3 className="font-semibold text-sm text-slate-500">Message WhatsApp</h3>
                  <button type="button" onClick={() => copy(result.whatsapp_post, "wa")} className="text-xs text-blue-600 flex items-center gap-1">
                    {copied === "wa" ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />} Copier
                  </button>
                </div>
                <pre className="text-sm text-slate-700 whitespace-pre-wrap font-sans">{result.whatsapp_post}</pre>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
