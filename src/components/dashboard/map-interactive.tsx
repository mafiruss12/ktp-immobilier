"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

type Point = {
  id: string;
  titre?: string;
  adresse?: string;
  latitude: number;
  longitude: number;
};

export function MapInteractive({ points }: { points: Point[] }) {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let map: import("leaflet").Map | null = null;
    let cancelled = false;

    (async () => {
      const L = await import("leaflet");
      // @ts-expect-error css side effect
      await import("leaflet/dist/leaflet.css");
      if (cancelled) return;

      const el = document.getElementById("ktp-map");
      if (!el) return;

      const center: [number, number] =
        points.length > 0
          ? [points[0].latitude, points[0].longitude]
          : [5.36, -3.99];

      map = L.map(el).setView(center, points.length ? 12 : 11);
      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: "&copy; OpenStreetMap",
      }).addTo(map);

      const icon = L.icon({
        iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
        iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
        shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
        iconSize: [25, 41],
        iconAnchor: [12, 41],
      });

      const latlngs: [number, number][] = [];
      points.forEach((p) => {
        const ll: [number, number] = [p.latitude, p.longitude];
        latlngs.push(ll);
        L.marker(ll, { icon })
          .addTo(map!)
          .bindPopup(
            `<strong>${p.titre || "Bien"}</strong><br/>${p.adresse || ""}<br/><a href="/dashboard/biens/${p.id}">Ouvrir</a>`
          );
      });
      if (latlngs.length > 1) {
        L.polyline(latlngs, { color: "#2563eb", weight: 3, opacity: 0.7 }).addTo(map);
        map.fitBounds(L.latLngBounds(latlngs), { padding: [30, 30] });
      } else if (latlngs.length === 1) {
        map.setView(latlngs[0], 14);
      }
      setReady(true);
    })();

    return () => {
      cancelled = true;
      map?.remove();
    };
  }, [points]);

  return (
    <div>
      <div id="ktp-map" className="w-full h-[400px] rounded-2xl border overflow-hidden bg-slate-100 z-0" />
      {!ready ? <p className="text-xs text-slate-400 mt-2">Chargement de la carte…</p> : null}
      <ul className="mt-4 grid sm:grid-cols-2 gap-2">
        {points.map((p) => (
          <li key={p.id}>
            <Link href={`/dashboard/biens/${p.id}`} className="block rounded-xl border bg-white p-3 text-sm hover:shadow">
              <span className="font-medium">{p.titre || "Bien"}</span>
              <span className="block text-xs text-slate-500">{p.adresse}</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
