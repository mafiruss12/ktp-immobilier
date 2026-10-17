"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { listVillesNoms } from "@/lib/locations-ci";

export function HeroSearchBar() {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [tx, setTx] = useState("");
  const [ville, setVille] = useState("");
  const villes = listVillesNoms().slice(0, 40);

  function go(e: React.FormEvent) {
    e.preventDefault();
    const params = new URLSearchParams();
    if (q.trim()) params.set("q", q.trim());
    if (tx) params.set("transaction", tx);
    if (ville) params.set("ville", ville);
    router.push(`/annonces${params.toString() ? `?${params}` : ""}`);
  }

  return (
    <form
      onSubmit={go}
      className="w-full max-w-3xl mx-auto rounded-2xl bg-white shadow-2xl shadow-black/20 p-2 sm:p-3 flex flex-col sm:flex-row gap-2"
    >
      <input
        className="flex-1 rounded-xl border border-slate-200 px-4 py-3 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-orange-400"
        placeholder="Ville, quartier, type de bien…"
        value={q}
        onChange={(e) => setQ(e.target.value)}
      />
      <select
        className="rounded-xl border border-slate-200 px-3 py-3 text-sm text-slate-700 bg-white"
        value={tx}
        onChange={(e) => setTx(e.target.value)}
      >
        <option value="">Louer / Acheter</option>
        <option value="LOCATION">Location</option>
        <option value="VENTE">Vente</option>
      </select>
      <select
        className="rounded-xl border border-slate-200 px-3 py-3 text-sm text-slate-700 bg-white max-w-[140px]"
        value={ville}
        onChange={(e) => setVille(e.target.value)}
      >
        <option value="">Ville</option>
        {villes.map((v) => (
          <option key={v} value={v}>
            {v}
          </option>
        ))}
      </select>
      <button
        type="submit"
        className="rounded-xl bg-gradient-to-r from-orange-500 to-amber-500 text-white font-semibold px-6 py-3 text-sm hover:from-orange-600 hover:to-amber-600 transition shadow-lg shadow-orange-500/25"
      >
        Rechercher
      </button>
    </form>
  );
}
