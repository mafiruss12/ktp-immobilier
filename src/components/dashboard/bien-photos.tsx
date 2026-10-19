"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";

type Media = { id: string; url?: string; type?: string; is_cover?: boolean };

const MIN_PHOTOS = 6;

export function BienPhotos({ bienId }: { bienId: string }) {
  const [photos, setPhotos] = useState<Media[]>([]);
  const [url, setUrl] = useState("");
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState("");

  const imageCount = useMemo(
    () => photos.filter((p) => String(p.type || "image") !== "video").length,
    [photos]
  );
  const videoCount = useMemo(
    () => photos.filter((p) => String(p.type) === "video").length,
    [photos]
  );
  const mediaReady = imageCount >= MIN_PHOTOS && videoCount >= 1;
  const [publishing, setPublishing] = useState(false);
  const [publishMsg, setPublishMsg] = useState("");

  async function publishNow() {
    if (!mediaReady) {
      setErr(`Il faut au moins ${MIN_PHOTOS} photos et 1 vidéo avant de publier.`);
      return;
    }
    setPublishing(true);
    setPublishMsg("");
    setErr("");
    try {
      const res = await fetch(`/api/biens/${bienId}`, {
        method: "PATCH",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "PUBLIE" }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErr(json.error || "Publication impossible");
      } else {
        setPublishMsg("Annonce publiée — visible sur le site public immédiatement (sans validation admin).");
      }
    } catch {
      setErr("Erreur réseau");
    }
    setPublishing(false);
  }

  async function load() {
    const res = await fetch(`/api/biens/${bienId}/photos`, { credentials: "include" });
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
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ url, is_cover: imageCount === 0, type: "image" }),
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

  async function uploadFiles(files: FileList | File[]) {
    const list = Array.from(files);
    if (!list.length) return;
    setLoading(true);
    setErr("");
    let ok = 0;
    let fail = 0;
    for (let i = 0; i < list.length; i++) {
      const file = list[i];
      setProgress(`Envoi ${i + 1}/${list.length}…`);
      const fd = new FormData();
      fd.append("file", file);
      fd.append("bien_id", bienId);
      fd.append("kind", file.type.startsWith("video/") ? "video" : "photo");
      try {
        const res = await fetch("/api/upload", {
          method: "POST",
          credentials: "include",
          body: fd,
        });
        if (res.ok) ok++;
        else {
          fail++;
          const j = await res.json().catch(() => ({}));
          setErr(j.error || "Échec d'un fichier");
        }
      } catch {
        fail++;
        setErr("Erreur réseau pendant l'upload");
      }
    }
    setProgress(ok ? `${ok} fichier(s) ajouté(s)${fail ? `, ${fail} échec(s)` : ""}` : "");
    setLoading(false);
    await load();
  }

  async function remove(photoId: string) {
    if (!confirm("Supprimer ce média ?")) return;
    await fetch(`/api/biens/${bienId}/photos`, {
      method: "DELETE",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ photo_id: photoId }),
    });
    load();
  }

  return (
    <div className="mt-8 rounded-2xl border bg-white p-5 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-semibold text-slate-900">Photos & vidéo de l&apos;annonce</h2>
          <p className="text-xs text-slate-500 mt-1">
            Obligatoire pour publier : <strong>minimum {MIN_PHOTOS} photos</strong> +{" "}
            <strong>1 vidéo</strong>.
          </p>
        </div>
        <div
          className={`text-xs font-semibold px-3 py-1.5 rounded-full ${
            mediaReady ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-800"
          }`}
        >
          {imageCount}/{MIN_PHOTOS} photos · {videoCount}/1 vidéo
          {mediaReady ? " · Prêt" : " · Incomplet"}
        </div>
      </div>

      {err ? <p className="text-sm text-red-600 bg-red-50 p-2 rounded-lg">{err}</p> : null}
      {progress ? <p className="text-xs text-slate-500">{progress}</p> : null}

      <div className="grid sm:grid-cols-2 gap-3">
        <label className="flex flex-col items-center justify-center border-2 border-dashed rounded-xl p-5 cursor-pointer hover:bg-slate-50">
          <span className="text-sm font-medium text-blue-600 text-center">
            {loading ? "Upload…" : "Ajouter plusieurs photos"}
          </span>
          <span className="text-[11px] text-slate-400 mt-1">JPG, PNG · max 12 Mo / photo</span>
          <input
            type="file"
            accept="image/*"
            multiple
            className="hidden"
            disabled={loading}
            onChange={(e) => e.target.files && uploadFiles(e.target.files)}
          />
        </label>
        <label className="flex flex-col items-center justify-center border-2 border-dashed border-violet-200 rounded-xl p-5 cursor-pointer hover:bg-violet-50/40">
          <span className="text-sm font-medium text-violet-700 text-center">
            {loading ? "Upload…" : "Ajouter une vidéo"}
          </span>
          <span className="text-[11px] text-slate-400 mt-1">MP4, WebM · max 60 Mo</span>
          <input
            type="file"
            accept="video/*"
            className="hidden"
            disabled={loading}
            onChange={(e) => e.target.files && uploadFiles(e.target.files)}
          />
        </label>
      </div>

      <form onSubmit={addUrl} className="flex gap-2">
        <input
          className="flex-1 border rounded-xl px-3 py-2 text-sm"
          placeholder="Ou coller une URL d'image"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
        />
        <button
          type="submit"
          disabled={loading || !url.trim()}
          className="rounded-xl bg-slate-900 text-white px-4 py-2 text-sm disabled:opacity-50"
        >
          Ajouter
        </button>
      </form>


      {publishMsg ? (
        <p className="text-sm text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-xl px-3 py-2">{publishMsg}</p>
      ) : null}
      <button
        type="button"
        disabled={!mediaReady || loading || publishing}
        onClick={() => void publishNow()}
        className="w-full rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold py-3 disabled:opacity-50 disabled:cursor-not-allowed"
      >
        {publishing
          ? "Publication…"
          : mediaReady
            ? "Publier l’annonce maintenant"
            : `Publier (encore ${Math.max(0, MIN_PHOTOS - imageCount)} photo(s) et ${Math.max(0, 1 - videoCount)} vidéo)`}
      </button>

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        {photos.map((p) => {
          const isVideo = String(p.type) === "video";
          return (
            <div key={p.id} className="relative rounded-xl overflow-hidden border bg-slate-50 aspect-video">
              {isVideo ? (
                <video src={p.url} className="w-full h-full object-cover" controls muted />
              ) : (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={p.url} alt="" className="w-full h-full object-cover" />
              )}
              <span className="absolute top-1 left-1 text-[10px] bg-black/60 text-white px-1.5 py-0.5 rounded">
                {isVideo ? "Vidéo" : "Photo"}
              </span>
              <button
                type="button"
                onClick={() => remove(p.id)}
                className="absolute top-1 right-1 text-[10px] bg-red-600 text-white px-1.5 py-0.5 rounded"
              >
                Suppr.
              </button>
            </div>
          );
        })}
      </div>
      {photos.length === 0 ? (
        <p className="text-center text-sm text-slate-400 py-4">Aucun média pour l&apos;instant.</p>
      ) : null}
    </div>
  );
}
