"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { MapPin, Heart, Share2, BadgeCheck, Filter } from "lucide-react";
import { formatPrice } from "@/lib/utils";
import { DemandeVisiteBtn } from "./demande-visite-btn";
import { createClient } from "@/lib/supabase/client";

type Bien = {
  id: string;
  titre: string;
  prix: number;
  type: string;
  sous_type?: string | null;
  transaction: string;
  adresse: string;
  latitude?: number | null;
  longitude?: number | null;
  description?: string | null;
  photos_biens?: { url: string; is_cover: boolean }[];
};

export function AnnoncesClient({
  initialBiens,
  favorisIds: initialFav,
  isLoggedIn,
}: {
  initialBiens: Bien[];
  favorisIds: string[];
  isLoggedIn: boolean;
}) {
  const [favoris, setFavoris] = useState<Set<string>>(new Set(initialFav));
  const [showFilters, setShowFilters] = useState(false);
  const [filters, setFilters] = useState({
    transaction: "",
    type: "",
    prixMin: "",
    prixMax: "",
    q: "",
  });

  const filtered = useMemo(() => {
    return initialBiens.filter((b) => {
      if (filters.transaction && b.transaction !== filters.transaction) return false;
      if (filters.type && b.type !== filters.type) return false;
      if (filters.prixMin && Number(b.prix) < Number(filters.prixMin)) return false;
      if (filters.prixMax && Number(b.prix) > Number(filters.prixMax)) return false;
      if (filters.q) {
        const q = filters.q.toLowerCase();
        if (!b.titre.toLowerCase().includes(q) && !b.adresse.toLowerCase().includes(q)) return false;
      }
      return true;
    });
  }, [initialBiens, filters]);

  async function toggleFavori(bienId: string) {
    if (!isLoggedIn) {
      window.location.href = "/auth/login?redirect=/annonces";
      return;
    }
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    const next = new Set(favoris);
    if (next.has(bienId)) {
      next.delete(bienId);
      await supabase.from("favoris").delete().eq("client_id", user.id).eq("bien_id", bienId);
    } else {
      next.add(bienId);
      await supabase.from("favoris").insert({ client_id: user.id, bien_id: bienId });
    }
    setFavoris(next);
  }

  async function share(b: Bien) {
    const url = `${window.location.origin}/annonces`;
    const text = `🏠 ${b.titre}\n💰 ${formatPrice(Number(b.prix))}\n📍 ${b.adresse}\n\nVoir sur KTP Immobilier`;
    if (navigator.share) {
      try {
        await navigator.share({ title: b.titre, text, url });
        return;
      } catch {}
    }
    // WhatsApp fallback
    window.open(`https://wa.me/?text=${encodeURIComponent(text + "\n" + url)}`, "_blank");
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="bg-white border-b sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 h-14 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2">
            <img src="/brand/logo.svg" alt="KTP" className="w-8 h-8 rounded-lg" />
            <span className="font-semibold text-blue-900">KTP Immobilier</span>
          </Link>
          <div className="flex gap-2 items-center">
            <button type="button" onClick={() => setShowFilters(!showFilters)}
              className="p-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50">
              <Filter className="w-4 h-4" />
            </button>
            <Link href="/invest" className="text-sm font-medium text-orange-600 px-2">KTP Invest</Link>
            <Link href="/auth/login" className="text-sm font-medium text-slate-600 px-2">Connexion</Link>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-6">
        <h1 className="text-2xl font-bold text-slate-900 mb-1">Annonces publiées</h1>
        <p className="text-slate-500 text-sm mb-4">Anyama-Ebimpé — biens vérifiés KTP</p>

        {showFilters && (
          <div className="bg-white rounded-2xl border p-4 mb-6 grid sm:grid-cols-2 lg:grid-cols-5 gap-3">
            <input placeholder="Rechercher..." value={filters.q} onChange={(e) => setFilters({ ...filters, q: e.target.value })}
              className="px-3 py-2 rounded-xl border text-sm outline-none focus:ring-2 focus:ring-blue-500" />
            <select value={filters.transaction} onChange={(e) => setFilters({ ...filters, transaction: e.target.value })}
              className="px-3 py-2 rounded-xl border text-sm outline-none">
              <option value="">Location & Vente</option>
              <option value="LOCATION">Location</option>
              <option value="VENTE">Vente</option>
            </select>
            <select value={filters.type} onChange={(e) => setFilters({ ...filters, type: e.target.value })}
              className="px-3 py-2 rounded-xl border text-sm outline-none">
              <option value="">Tous types</option>
              <option value="MAISON">Maison</option>
              <option value="TERRAIN">Terrain</option>
            </select>
            <input type="number" placeholder="Prix min" value={filters.prixMin} onChange={(e) => setFilters({ ...filters, prixMin: e.target.value })}
              className="px-3 py-2 rounded-xl border text-sm outline-none" />
            <input type="number" placeholder="Prix max" value={filters.prixMax} onChange={(e) => setFilters({ ...filters, prixMax: e.target.value })}
              className="px-3 py-2 rounded-xl border text-sm outline-none" />
          </div>
        )}

        <p className="text-sm text-slate-500 mb-4">{filtered.length} annonce(s)</p>

        {!filtered.length ? (
          <div className="bg-white rounded-2xl border p-12 text-center text-slate-500">Aucune annonce ne correspond.</div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {filtered.map((b) => {
              const cover = b.photos_biens?.find((p) => p.is_cover)?.url || b.photos_biens?.[0]?.url;
              const isFav = favoris.has(b.id);
              return (
                <div key={b.id} className="bg-white rounded-2xl border border-slate-200 overflow-hidden hover:shadow-lg transition">
                  <div className="aspect-[16/10] bg-slate-100 relative">
                    {cover ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={cover} alt="" className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-4xl text-slate-300">🏠</div>
                    )}
                    <div className="absolute top-2 left-2 flex gap-1">
                      <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-blue-600 text-white flex items-center gap-0.5">
                        <BadgeCheck className="w-3 h-3" /> Vérifié KTP
                      </span>
                    </div>
                    <div className="absolute top-2 right-2 flex gap-1">
                      <button type="button" onClick={() => toggleFavori(b.id)}
                        className={`p-2 rounded-full bg-white/90 shadow ${isFav ? "text-red-500" : "text-slate-500"}`}>
                        <Heart className={`w-4 h-4 ${isFav ? "fill-current" : ""}`} />
                      </button>
                      <button type="button" onClick={() => share(b)}
                        className="p-2 rounded-full bg-white/90 shadow text-slate-600">
                        <Share2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                  <div className="p-4">
                    <div className="flex items-start justify-between gap-2">
                      <h2 className="font-semibold text-slate-900 line-clamp-1">{b.titre}</h2>
                      <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 shrink-0">{b.transaction}</span>
                    </div>
                    <p className="text-sm text-slate-500 flex items-center gap-1 mt-1">
                      <MapPin className="w-3.5 h-3.5" /> {b.adresse}
                    </p>
                    <p className="text-lg font-bold text-blue-700 mt-2">{formatPrice(Number(b.prix))}</p>
                    <p className="text-xs text-slate-400 mt-1">{b.type}{b.sous_type ? ` · ${String(b.sous_type).replace("_", " ")}` : ""}</p>
                    <div className="mt-3 space-y-2">
                      <DemandeVisiteBtn bienId={b.id} />
                      <Link
                        href={`/annonces/${b.id}`}
                        className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold shadow-sm transition"
                      >
                        Voir plus de détail
                      </Link>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
