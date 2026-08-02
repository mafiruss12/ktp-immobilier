"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { createClient } from "@/lib/supabase/client";
import { MapPin } from "lucide-react";
import Link from "next/link";

const MapView = dynamic(() => import("@/components/map-view"), { ssr: false, loading: () => <div className="h-[60vh] bg-slate-100 rounded-2xl animate-pulse" /> });

type Point = {
  id: string;
  titre: string;
  adresse: string;
  latitude: number;
  longitude: number;
  status: string;
  prix: number;
};

export default function CartePage() {
  const [points, setPoints] = useState<Point[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      const supabase = createClient();
      const { data: { user } } = await supabase.auth.getUser();
      const { data: profile } = await supabase.from("profiles").select("role").eq("id", user!.id).single();
      let q = supabase.from("biens").select("id, titre, adresse, latitude, longitude, status, prix")
        .not("latitude", "is", null).not("longitude", "is", null);
      if (profile?.role === "AGENT") q = q.eq("agent_id", user!.id);
      const { data } = await q;
      setPoints((data || []).map((b) => ({
        ...b,
        latitude: Number(b.latitude),
        longitude: Number(b.longitude),
        prix: Number(b.prix),
      })));
      setLoading(false);
    }
    load();
  }, []);

  // Simple nearest-neighbor order from first point
  const ordered = (() => {
    if (points.length < 2) return points;
    const remaining = [...points];
    const route: Point[] = [remaining.shift()!];
    while (remaining.length) {
      const last = route[route.length - 1];
      let best = 0;
      let bestD = Infinity;
      remaining.forEach((p, i) => {
        const d = Math.hypot(p.latitude - last.latitude, p.longitude - last.longitude);
        if (d < bestD) { bestD = d; best = i; }
      });
      route.push(remaining.splice(best, 1)[0]);
    }
    return route;
  })();

  return (
    <div>
      <h1 className="text-2xl font-bold text-slate-900 mb-1 flex items-center gap-2">
        <MapPin className="w-6 h-6" /> Carte & Tournées
      </h1>
      <p className="text-slate-500 text-sm mb-4">Biens géolocalisés + ordre de tournée optimisé</p>

      {loading ? (
        <div className="h-[50vh] bg-slate-100 rounded-2xl animate-pulse" />
      ) : points.length === 0 ? (
        <div className="bg-white rounded-2xl border p-10 text-center text-slate-500">
          Aucun bien avec GPS. Ajoutez des coordonnées via « GPS en 1 clic ».
        </div>
      ) : (
        <>
          <MapView points={points} />
          <div className="mt-6 bg-white rounded-2xl border p-5">
            <h2 className="font-semibold mb-3">Ordre de tournée suggéré ({ordered.length} stops)</h2>
            <ol className="space-y-2">
              {ordered.map((p, i) => (
                <li key={p.id} className="flex items-start gap-3 text-sm">
                  <span className="w-6 h-6 rounded-full bg-blue-600 text-white flex items-center justify-center text-xs font-bold shrink-0">{i + 1}</span>
                  <div>
                    <Link href={`/dashboard/biens`} className="font-medium text-slate-900 hover:text-blue-600">{p.titre}</Link>
                    <p className="text-slate-500 text-xs">{p.adresse}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </>
      )}
    </div>
  );
}
