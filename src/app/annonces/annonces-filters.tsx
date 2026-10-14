"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { PAYS_DEFAUT, VILLES_CI, getVille } from "@/lib/locations-ci";

export type AnnonceCard = {
  id: string;
  titre?: string;
  adresse?: string;
  prix?: number;
  cover?: string | null;
  ville?: string | null;
  quartier?: string | null;
  village?: string | null;
  pays?: string | null;
  type?: string | null;
  transaction?: string | null;
};

function locationText(b: AnnonceCard) {
  return [b.quartier, b.village, b.ville, b.pays, b.adresse].filter(Boolean).join(" ").toLowerCase();
}

function formatLoc(b: AnnonceCard) {
  const bits = [b.quartier, b.village, b.ville, b.adresse].filter(Boolean);
  return bits.length ? bits.join(" · ") : "Localisation à préciser";
}

function badgeTx(t?: string | null) {
  if (!t) return null;
  const u = t.toUpperCase();
  if (u.includes("LOC")) return { label: "Location", cls: "bg-blue-500/90 text-white" };
  if (u.includes("VEN")) return { label: "Vente", cls: "bg-emerald-500/90 text-white" };
  return { label: t, cls: "bg-slate-700/90 text-white" };
}

function badgeType(t?: string | null) {
  if (!t) return null;
  const u = t.toUpperCase();
  if (u.includes("TER")) return "Terrain";
  if (u.includes("MAI")) return "Maison";
  return t;
}

export function AnnoncesFilters({ items }: { items: AnnonceCard[] }) {
  const [pays, setPays] = useState(PAYS_DEFAUT);
  const [ville, setVille] = useState("");
  const [quartier, setQuartier] = useState("");
  const [village, setVillage] = useState("");
  const [q, setQ] = useState("");

  const villeData = ville ? getVille(ville) : undefined;
  const quartiers = villeData?.quartiers || [];
  const villages = villeData?.villages || [];

  const filtered = useMemo(() => {
    return items.filter((b) => {
      const hay = locationText(b);
      const title = (b.titre || "").toLowerCase();
      if (q.trim()) {
        const s = q.trim().toLowerCase();
        if (!title.includes(s) && !hay.includes(s)) return false;
      }
      if (ville) {
        const v = ville.toLowerCase();
        const hasStructured = (b.ville || "").toLowerCase() === v;
        if (!hasStructured && !hay.includes(v)) return false;
      }
      if (quartier) {
        const qq = quartier.toLowerCase();
        const hasStructured = (b.quartier || "").toLowerCase() === qq;
        if (!hasStructured && !hay.includes(qq)) return false;
      }
      if (village) {
        const vg = village.toLowerCase();
        const hasStructured = (b.village || "").toLowerCase() === vg;
        if (!hasStructured && !hay.includes(vg)) return false;
      }
      if (pays && pays !== PAYS_DEFAUT && b.pays && b.pays !== pays) return false;
      return true;
    });
  }, [items, pays, ville, quartier, village, q]);

  function reset() {
    setPays(PAYS_DEFAUT);
    setVille("");
    setQuartier("");
    setVillage("");
    setQ("");
  }

  return (
    <div>
      {/* Filtres premium */}
      <div className="rounded-3xl border border-slate-200/80 bg-white p-4 sm:p-6 mb-8 shadow-xl shadow-slate-200/40">
        <div className="flex items-center justify-between gap-3 mb-4">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">Filtrer les annonces</h2>
            <p className="text-xs text-slate-500">Pays · ville · quartier · village · recherche</p>
          </div>
          <button
            type="button"
            onClick={reset}
            className="text-xs font-medium text-slate-500 hover:text-orange-600 px-3 py-1.5 rounded-lg hover:bg-orange-50 transition"
          >
            Réinitialiser
          </button>
        </div>

        <div className="mb-3">
          <label className="sr-only">Recherche</label>
          <div className="relative">
            <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400">
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" />
              </svg>
            </span>
            <input
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Rechercher un titre, un quartier…"
              className="w-full rounded-2xl border border-slate-200 bg-slate-50 pl-10 pr-4 py-3 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-orange-400/40 focus:border-orange-300 transition"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <label className="flex flex-col gap-1.5 text-xs font-semibold text-slate-600">
            Pays
            <select
              value={pays}
              onChange={(e) => setPays(e.target.value)}
              className="rounded-xl border border-slate-200 px-3 py-2.5 text-sm text-slate-900 bg-slate-50 focus:outline-none focus:ring-2 focus:ring-orange-400/30"
            >
              <option value={PAYS_DEFAUT}>{PAYS_DEFAUT}</option>
            </select>
          </label>
          <label className="flex flex-col gap-1.5 text-xs font-semibold text-slate-600">
            Ville
            <select
              value={ville}
              onChange={(e) => {
                setVille(e.target.value);
                setQuartier("");
                setVillage("");
              }}
              className="rounded-xl border border-slate-200 px-3 py-2.5 text-sm text-slate-900 bg-slate-50 focus:outline-none focus:ring-2 focus:ring-orange-400/30"
            >
              <option value="">Toutes les villes</option>
              {VILLES_CI.map((v) => (
                <option key={v.nom} value={v.nom}>
                  {v.nom}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1.5 text-xs font-semibold text-slate-600">
            Quartier
            <select
              value={quartier}
              onChange={(e) => setQuartier(e.target.value)}
              disabled={!ville}
              className="rounded-xl border border-slate-200 px-3 py-2.5 text-sm text-slate-900 bg-slate-50 disabled:opacity-45 focus:outline-none focus:ring-2 focus:ring-orange-400/30"
            >
              <option value="">Tous les quartiers</option>
              {quartiers.map((qq) => (
                <option key={qq} value={qq}>
                  {qq}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1.5 text-xs font-semibold text-slate-600">
            Village
            <select
              value={village}
              onChange={(e) => setVillage(e.target.value)}
              disabled={!ville || villages.length === 0}
              className="rounded-xl border border-slate-200 px-3 py-2.5 text-sm text-slate-900 bg-slate-50 disabled:opacity-45 focus:outline-none focus:ring-2 focus:ring-orange-400/30"
            >
              <option value="">Tous les villages</option>
              {villages.map((vg) => (
                <option key={vg} value={vg}>
                  {vg}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="mt-4 flex items-center gap-2 text-xs text-slate-500">
          <span className="inline-flex h-6 min-w-[1.5rem] items-center justify-center rounded-full bg-orange-100 text-orange-700 font-bold px-2">
            {filtered.length}
          </span>
          résultat{filtered.length > 1 ? "s" : ""}
          {ville ? ` · ${ville}` : ""}
          {quartier ? ` · ${quartier}` : ""}
          {village ? ` · ${village}` : ""}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-3xl border border-slate-200 bg-white p-10 text-center">
          <p className="text-slate-700 font-medium">Aucune annonce ne correspond à ces filtres.</p>
          <p className="text-sm text-slate-500 mt-1">Élargissez la zone ou réinitialisez les filtres.</p>
          <button
            type="button"
            onClick={reset}
            className="mt-4 text-sm font-semibold text-orange-600 hover:text-orange-700"
          >
            Tout réafficher
          </button>
        </div>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((b) => {
            const tx = badgeTx(b.transaction);
            const ty = badgeType(b.type);
            return (
              <Link
                key={b.id}
                href={`/annonces/${b.id}`}
                className="group flex flex-col rounded-3xl border border-slate-200/80 bg-white overflow-hidden shadow-lg shadow-slate-200/50 hover:shadow-2xl hover:shadow-slate-300/50 hover:-translate-y-1 transition-all duration-300"
              >
                <div className="aspect-[4/3] bg-gradient-to-br from-slate-200 to-slate-300 relative overflow-hidden">
                  {b.cover ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={b.cover}
                      alt=""
                      className="w-full h-full object-cover transition duration-500 group-hover:scale-105"
                    />
                  ) : (
                    <div className="absolute inset-0 flex flex-col items-center justify-center text-slate-400 gap-2">
                      <svg className="w-12 h-12 opacity-40" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 21h19.5m-18-18v18m10.5-18v18m6-13.5V21M6.75 6.75h.75m-.75 3h.75m-.75 3h.75m3-6h.75m-.75 3h.75m-.75 3h.75M6.75 21v-3.375c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21M3 3h12m-.75 4.5H21m-3.75 0h.008v.008h-.008v-.008zm0 3h.008v.008h-.008v-.008zm0 3h.008v.008h-.008v-.008z" />
                      </svg>
                      <span className="text-xs font-medium">Photo à venir</span>
                    </div>
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950/50 via-transparent to-transparent opacity-80" />
                  <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
                    {tx && (
                      <span className={`px-2.5 py-1 rounded-full text-[11px] font-bold uppercase tracking-wide shadow ${tx.cls}`}>
                        {tx.label}
                      </span>
                    )}
                    {ty && (
                      <span className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-white/90 text-slate-800 shadow">
                        {ty}
                      </span>
                    )}
                  </div>
                  <div className="absolute bottom-3 left-3 right-3">
                    <p className="text-white font-bold text-lg drop-shadow-md">
                      {typeof b.prix === "number"
                        ? `${Number(b.prix).toLocaleString("fr-FR")} FCFA`
                        : "Prix sur demande"}
                    </p>
                  </div>
                </div>
                <div className="p-5 flex flex-col flex-1">
                  <h2 className="font-bold text-slate-900 line-clamp-2 text-base group-hover:text-orange-600 transition">
                    {b.titre || "Bien immobilier"}
                  </h2>
                  <p className="text-sm text-slate-500 mt-2 flex items-start gap-1.5 line-clamp-2">
                    <svg className="w-4 h-4 shrink-0 mt-0.5 text-orange-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M15 10.5a3 3 0 11-6 0 3 3 0 016 0z" />
                      <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 10.5c0 7.142-7.5 11.25-7.5 11.25S4.5 17.642 4.5 10.5a7.5 7.5 0 1115 0z" />
                    </svg>
                    {formatLoc(b)}
                  </p>
                  <span className="mt-auto pt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-orange-600">
                    Voir le détail
                    <span className="transition-transform group-hover:translate-x-0.5" aria-hidden>
                      →
                    </span>
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
