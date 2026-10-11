"use client";

import { FormEvent, useEffect, useState } from "react";

type Photo = { id: string; url?: string; is_cover?: boolean };

export function BienPhotos({ bienId }: { bienId: string }) {
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [url, setUrl] = useState("");
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(false);

  async function load() {
    const res = await fetch(`/api/biens/${bienId}/photos`);
    const json = await res.json();
    if (res.ok) setPhotos(json.photos || []);
  }

  useEffect(() => {
    load();
  }, [bienId]);

  async function add(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setErr("");
    const res = await fetch(`/api/biens/${bienId}/photos`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ url, is_cover: photos.length === 0 }),
    });
    const json = await res.json();
    setLoading(false);
    if (!res.ok) {
      setErr(json.error || "Erreur");
      return;
    }
    setUrl("");
    load();
  }

  async function remove(photoId: string) {
    if (!confirm("Supprimer cette photo ?")) return;
    await fetch(`/api/biens/${bienId}/photos`, {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ photo_id: photoId }),
    });
    load();
  }

  return (
    <div className="mt-8 rounded-2xl border bg-white p-5 space-y-3">
      <h2 className="font-semibold">Photos du bien</h2>
      <p className="text-xs text-slate-500">Collez une URL d&apos;image (hébergement externe ou CDN).</p>
      {err ? <p className="text-sm text-red-600">{err}</p> : null}
      <form onSubmit={add} className="flex flex-col sm:flex-row gap-2">
        <input
          className="flex-1 border rounded-xl px-3 py-2 text-sm"
          placeholder="https://..."
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          required
        />
        <button type="submit" disabled={loading} className="rounded-xl bg-blue-600 text-white px-4 py-2 text-sm">
          Ajouter
        </button>
      </form>
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        {photos.map((p) => (
          <div key={p.id} className="relative rounded-xl overflow-hidden border">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={String(p.url)} alt="" className="w-full h-28 object-cover" />
            <button
              type="button"
              onClick={() => remove(p.id)}
              className="absolute top-1 right-1 bg-black/60 text-white text-[10px] px-2 py-0.5 rounded"
            >
              Suppr.
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
