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
};

function locationText(b: AnnonceCard) {
  return [b.quartier, b.village, b.ville, b.pays, b.adresse].filter(Boolean).join(" ").toLowerCase();
}

export function AnnoncesFilters({ items }: { items: AnnonceCard[] }) {
  const [pays, setPays] = useState(PAYS_DEFAUT);
  const [ville, setVille] = useState("");
  const [quartier, setQuartier] = useState("");
  const [village, setVillage] = useState("");

  const villeData = ville ? getVille(ville) : undefined;
  const quartiers = villeData?.quartiers || [];
  const villages = villeData?.villages || [];

  const filtered = useMemo(() => {
    return items.filter((b) => {
      const hay = locationText(b);
      if (ville) {
        const v = ville.toLowerCase();
        const hasStructured = (b.ville || "").toLowerCase() === v;
        if (!hasStructured && !hay.includes(v)) return false;
      }
      if (quartier) {
        const q = quartier.toLowerCase();
        const hasStructured = (b.quartier || "").toLowerCase() === q;
        if (!hasStructured && !hay.includes(q)) return false;
      }
      if (village) {
        const vg = village.toLowerCase();
        const hasStructured = (b.village || "").toLowerCase() === vg;
        if (!hasStructured && !hay.includes(vg)) return false;
      }
      // pays: défaut CI — on ne filtre strictement que si autre pays renseigné sur le bien
      if (pays && pays !== PAYS_DEFAUT && b.pays && b.pays !== pays) return false;
      return true;
    });
  }, [items, pays, ville, quartier, village]);

  function reset() {
    setPays(PAYS_DEFAUT);
    setVille("");
    setQuartier("");
    setVillage("");
  }

  return (
    <div>
      <div className="rounded-2xl border bg-white p-4 sm:p-5 mb-6 shadow-sm">
        <div className="flex flex-wrap items-end gap-3">
          <label className="flex flex-col gap-1 text-xs font-medium text-slate-600 min-w-[140px] flex-1">
            Pays
            <select
              value={pays}
              onChange={(e) => setPays(e.target.value)}
              className="rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 bg-white"
            >
              <option value={PAYS_DEFAUT}>{PAYS_DEFAUT}</option>
            </select>
          </label>
          <label className="flex flex-col gap-1 text-xs font-medium text-slate-600 min-w-[140px] flex-1">
            Ville
            <select
              value={ville}
              onChange={(e) => {
                setVille(e.target.value);
                setQuartier("");
                setVillage("");
              }}
              className="rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 bg-white"
            >
              <option value="">Toutes les villes</option>
              {VILLES_CI.map((v) => (
                <option key={v.nom} value={v.nom}>
                  {v.nom}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1 text-xs font-medium text-slate-600 min-w-[140px] flex-1">
            Quartier
            <select
              value={quartier}
              onChange={(e) => setQuartier(e.target.value)}
              disabled={!ville}
              className="rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 bg-white disabled:opacity-50"
            >
              <option value="">Tous les quartiers</option>
              {quartiers.map((q) => (
                <option key={q} value={q}>
                  {q}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1 text-xs font-medium text-slate-600 min-w-[140px] flex-1">
            Village
            <select
              value={village}
              onChange={(e) => setVillage(e.target.value)}
              disabled={!ville || villages.length === 0}
              className="rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 bg-white disabled:opacity-50"
            >
              <option value="">Tous les villages</option>
              {villages.map((vg) => (
                <option key={vg} value={vg}>
                  {vg}
                </option>
              ))}
            </select>
          </label>
          <button
            type="button"
            onClick={reset}
            className="px-4 py-2 rounded-lg border border-slate-200 text-sm font-medium text-slate-600 hover:bg-slate-50"
          >
            Réinitialiser
          </button>
        </div>
        <p className="text-xs text-slate-500 mt-3">
          {filtered.length} annonce{filtered.length > 1 ? "s" : ""} trouvée{filtered.length > 1 ? "s" : ""}
          {ville ? ` · ${ville}` : ""}
          {quartier ? ` · ${quartier}` : ""}
          {village ? ` · ${village}` : ""}
        </p>
      </div>

      {filtered.length === 0 ? (
        <p className="text-slate-500">Aucune annonce ne correspond à ces filtres.</p>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((b) => (
            <Link
              key={b.id}
              href={`/annonces/${b.id}`}
              className="rounded-2xl border bg-white overflow-hidden hover:shadow-lg transition"
            >
              <div className="aspect-[4/3] bg-slate-200 relative">
                {b.cover ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={b.cover} alt="" className="w-full h-full object-cover" />
                ) : (
                  <div className="absolute inset-0 flex items-center justify-center text-slate-400 text-sm">
                    Sans photo
                  </div>
                )}
              </div>
              <div className="p-4">
                <h2 className="font-semibold line-clamp-2">{b.titre || "Bien"}</h2>
                <p className="text-sm text-slate-500 mt-1 line-clamp-1">
                  {[b.quartier, b.village, b.ville, b.adresse].filter(Boolean).join(" · ") || "—"}
                </p>
                <p className="text-blue-600 font-bold mt-2">
                  {typeof b.prix === "number"
                    ? `${Number(b.prix).toLocaleString("fr-FR")} FCFA`
                    : "—"}
                </p>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
