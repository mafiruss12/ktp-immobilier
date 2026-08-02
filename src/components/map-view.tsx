"use client";

import { useEffect } from "react";
import { MapContainer, TileLayer, Marker, Popup } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

type Point = {
  id: string;
  titre: string;
  adresse: string;
  latitude: number;
  longitude: number;
  status: string;
  prix: number;
};

// Fix default marker icons in webpack
const icon = L.icon({
  iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
  iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
  shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
  iconSize: [25, 41],
  iconAnchor: [12, 41],
});

export default function MapView({ points }: { points: Point[] }) {
  const center: [number, number] = points.length
    ? [points[0].latitude, points[0].longitude]
    : [5.494, -4.017]; // Anyama approx

  useEffect(() => {
    // ensure leaflet CSS
  }, []);

  return (
    <div className="h-[55vh] min-h-[320px] rounded-2xl overflow-hidden border border-slate-200 z-0 relative">
      <MapContainer center={center} zoom={13} style={{ height: "100%", width: "100%" }} scrollWheelZoom>
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OSM</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        {points.map((p) => (
          <Marker key={p.id} position={[p.latitude, p.longitude]} icon={icon}>
            <Popup>
              <strong>{p.titre}</strong>
              <br />
              {p.adresse}
              <br />
              <span className="text-xs">{p.status}</span>
            </Popup>
          </Marker>
        ))}
      </MapContainer>
    </div>
  );
}
