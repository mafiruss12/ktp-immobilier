"use client";

import { FormEvent, useState } from "react";
import { Sparkles, Loader2 } from "lucide-react";

export default function IaPage() {
  const [titre, setTitre] = useState("");
  const [adresse, setAdresse] = useState("");
  const [result, setResult] = useState("");
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");

  async function generer(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setErr("");
    setResult("");
    const res = await fetch("/api/ia/generer-annonce", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ titre, adresse }),
    });
    const json = await res.json();
    setLoading(false);
    if (!res.ok) {
      setErr(json.error || "Erreur");
      return;
    }
    setResult(json.annonce || json.text || "");
  }

  return (
    <div className="max-w-2xl">
      <h1 className="text-2xl font-bold text-slate-900 mb-1 flex items-center gap-2">
        <Sparkles className="w-6 h-6 text-violet-600" /> Assistant IA
      </h1>
      <p className="text-slate-500 text-sm mb-6">Générez un texte d&apos;annonce à partir du titre et de l&apos;adresse</p>
      <form onSubmit={generer} className="rounded-2xl border bg-white p-5 space-y-3">
        {err ? <p className="text-sm text-red-600">{err}</p> : null}
        <input className="w-full border rounded-xl px-3 py-2" placeholder="Titre du bien" value={titre} onChange={(e) => setTitre(e.target.value)} required />
        <input className="w-full border rounded-xl px-3 py-2" placeholder="Adresse / quartier" value={adresse} onChange={(e) => setAdresse(e.target.value)} />
        <button disabled={loading} className="rounded-xl bg-violet-600 text-white px-4 py-2.5 text-sm font-medium flex items-center gap-2">
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
          Générer l&apos;annonce
        </button>
      </form>
      {result ? (
        <div className="mt-4 rounded-2xl border bg-violet-50/50 p-5">
          <p className="text-xs font-medium text-violet-700 mb-2">Texte généré</p>
          <p className="text-slate-800 whitespace-pre-wrap">{result}</p>
          <button
            type="button"
            className="mt-3 text-sm text-violet-700 font-medium"
            onClick={() => navigator.clipboard.writeText(result)}
          >
            Copier
          </button>
        </div>
      ) : null}
    </div>
  );
}
