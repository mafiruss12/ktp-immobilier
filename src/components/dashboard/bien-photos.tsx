"use client";

import { FormEvent, useEffect, useState } from "react";

type Photo = { id: string; url?: string; type?: string; is_cover?: boolean };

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

  async function addUrl(e: FormEvent) {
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

  async function onFile(file: File | null) {
    if (!file) return;
    setLoading(true);
    setErr("");
    const fd = new FormData();
    fd.append("file", file);
    fd.append("bien_id", bienId);
    fd.append("kind", file.type.startsWith("video/") ? "video" : "photo");
    const res = await fetch("/api/upload", { method: "POST", body: fd });
    const json = await res.json();
    setLoading(false);
    if (!res.ok) {
      setErr(json.error || "Upload impossible");
      return;
    }
    load();
  }

  async function remove(photoId: string) {
    if (!confirm("Supprimer ce média ?")) return;
    await fetch(`/api/biens/${bienId}/photos`, {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ photo_id: photoId }),
    });
    load();
  }

  return (
    <div className="mt-8 rounded-2xl border bg-white p-5 space-y-3">
      <h2 className="font-semibold">Photos & vidéos</h2>
      <p className="text-xs text-slate-500">Prenez une photo, choisissez dans la galerie, ou collez une URL.</p>
      {err ? <p className="text-sm text-red-600">{err}</p> : null}

      <label className="flex flex-col items-center justify-center border-2 border-dashed rounded-xl p-6 cursor-pointer hover:bg-slate-50">
        <span className="text-sm font-medium text-blue-600">
          {loading ? "Envoi…" : "📷 / 🎬 Prendre ou choisir un fichier"}
        </span>
        <input
          type="file"
          accept="image/*,video/*"
          capture="environment"
          className="hidden"
          disabled={loading}
          onChange={(e) => onFile(e.target.files?.[0] || null)}
        />
      </label>

      <form onSubmit={addUrl} className="flex flex-col sm:flex-row gap-2">
        <input
          className="flex-1 border rounded-xl px-3 py-2 text-sm"
          placeholder="Ou coller une URL…"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
        />
        <button type="submit" disabled={loading || !url} className="rounded-xl bg-blue-600 text-white px-4 py-2 text-sm disabled:opacity-50">
          Ajouter URL
        </button>
      </form>

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        {photos.map((p) => (
          <div key={p.id} className="relative rounded-xl overflow-hidden border bg-slate-100 aspect-video">
            {String(p.type) === "video" ? (
              <video src={String(p.url)} className="w-full h-full object-cover" controls />
            ) : (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={String(p.url)} alt="" className="w-full h-full object-cover" />
            )}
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
