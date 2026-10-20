"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import { Loader2, ImagePlus, Video, CheckCircle2 } from "lucide-react";

type Media = { id: string; url?: string; type?: string; is_cover?: boolean };

const PHOTO_SLOTS = 12;
const VIDEO_SLOTS = 3;

/** Compresse une image navigateur → JPEG dataURL (pour secours sans bucket). */
async function compressImageFile(file: File, maxEdge = 1600, quality = 0.72): Promise<string> {
  const bitmap = await createImageBitmap(file);
  let { width, height } = bitmap;
  const scale = Math.min(1, maxEdge / Math.max(width, height));
  width = Math.round(width * scale);
  height = Math.round(height * scale);
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas indisponible");
  ctx.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();
  // Baisser la qualité jusqu'à ~650 Ko
  let q = quality;
  let dataUrl = canvas.toDataURL("image/jpeg", q);
  while (dataUrl.length > 900_000 && q > 0.4) {
    q -= 0.08;
    dataUrl = canvas.toDataURL("image/jpeg", q);
  }
  return dataUrl;
}

export function BienPhotos({ bienId }: { bienId: string }) {
  const [photos, setPhotos] = useState<Media[]>([]);
  const [url, setUrl] = useState("");
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState("");
  const [uploadingNames, setUploadingNames] = useState<string[]>([]);
  const [publishing, setPublishing] = useState(false);
  const [publishMsg, setPublishMsg] = useState("");

  const images = useMemo(
    () => photos.filter((p) => String(p.type || "image") !== "video"),
    [photos]
  );
  const videos = useMemo(
    () => photos.filter((p) => String(p.type) === "video"),
    [photos]
  );
  const imageCount = images.length;
  const videoCount = videos.length;

  async function publishNow() {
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
      if (!res.ok) setErr(json.error || "Publication impossible");
      else setPublishMsg("Annonce publiée — visible sur le site public.");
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
    setProgress("Ajout de l'URL…");
    const res = await fetch(`/api/biens/${bienId}/photos`, {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ url, is_cover: imageCount === 0, type: "image" }),
    });
    const json = await res.json();
    setLoading(false);
    setProgress("");
    if (!res.ok) {
      setErr(json.error || "Erreur");
      return;
    }
    setUrl("");
    setProgress("Image ajoutée ✓");
    await load();
  }

  async function uploadOneImage(file: File, index: number, total: number) {
    setProgress(`Compression ${index}/${total} : ${file.name}…`);
    const dataUrl = await compressImageFile(file);
    setProgress(`Envoi ${index}/${total} : ${file.name}…`);
    // 1) Essai FormData Storage
    const fd = new FormData();
    fd.append("file", file);
    fd.append("bien_id", bienId);
    fd.append("kind", "photo");
    let res = await fetch("/api/upload", { method: "POST", credentials: "include", body: fd });
    if (res.ok) return { ok: true as const };
    const j = await res.json().catch(() => ({}));
    // 2) Secours JSON compressé
    if (res.status === 503 || j.code === "STORAGE_MISSING" || String(j.error || "").includes("Bucket")) {
      setProgress(`Secours ${index}/${total} (sans bucket)…`);
      res = await fetch("/api/upload", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ bien_id: bienId, kind: "photo", data_url: dataUrl }),
      });
      if (res.ok) return { ok: true as const, inline: true };
      const j2 = await res.json().catch(() => ({}));
      return { ok: false as const, error: j2.error || j.error || "Échec photo" };
    }
    return { ok: false as const, error: j.error || "Échec photo" };
  }

  async function uploadFiles(files: FileList | File[]) {
    const list = Array.from(files);
    if (!list.length) return;
    setLoading(true);
    setErr("");
    let ok = 0;
    let fail = 0;
    const names: string[] = [];
    for (let i = 0; i < list.length; i++) {
      const file = list[i];
      names.push(file.name);
      setUploadingNames([...names]);
      try {
        if (file.type.startsWith("video/")) {
          setProgress(`Envoi vidéo ${i + 1}/${list.length} : ${file.name}…`);
          const fd = new FormData();
          fd.append("file", file);
          fd.append("bien_id", bienId);
          fd.append("kind", "video");
          const res = await fetch("/api/upload", { method: "POST", credentials: "include", body: fd });
          if (res.ok) {
            ok++;
            setProgress(`✓ Vidéo enregistrée (${ok})`);
            await load();
          } else {
            fail++;
            const j = await res.json().catch(() => ({}));
            setErr(
              j.error ||
                "Vidéo impossible sans Firebase Storage (Console → Storage → Commencer)."
            );
          }
        } else if (file.type.startsWith("image/")) {
          const r = await uploadOneImage(file, i + 1, list.length);
          if (r.ok) {
            ok++;
            setProgress(`✓ Photo enregistrée (${ok}/${list.length})`);
            await load();
          } else {
            fail++;
            setErr(r.error || "Échec");
          }
        } else {
          fail++;
          setErr("Type de fichier non supporté");
        }
      } catch {
        fail++;
        setErr("Erreur réseau pendant l'upload");
      }
    }
    setProgress(
      ok ? `${ok} fichier(s) sur la plateforme${fail ? `, ${fail} échec(s)` : ""} ✓` : fail ? "Aucun fichier envoyé" : ""
    );
    setUploadingNames([]);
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

  const emptyPhotoSlots = Math.max(0, PHOTO_SLOTS - imageCount);
  const emptyVideoSlots = Math.max(0, VIDEO_SLOTS - videoCount);

  return (
    <div className="mt-8 rounded-2xl border bg-white p-5 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-semibold text-slate-900">Photos & vidéos de l&apos;annonce</h2>
          <p className="text-xs text-slate-500 mt-1">
            Plusieurs photos possibles — <strong>non obligatoire</strong> pour publier.
            Max 25 Mo / photo · 150 Mo / vidéo.
          </p>
        </div>
        <div className="text-xs font-semibold px-3 py-1.5 rounded-full bg-slate-100 text-slate-700">
          {imageCount} photo(s) · {videoCount} vidéo(s)
        </div>
      </div>

      {loading || progress ? (
        <div className="rounded-xl border border-blue-200 bg-blue-50 px-3 py-3 text-sm text-blue-900 flex items-start gap-2">
          {loading ? (
            <Loader2 className="w-5 h-5 animate-spin shrink-0 mt-0.5" />
          ) : (
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
          )}
          <div>
            <p className="font-medium">{progress || "Traitement…"}</p>
            {uploadingNames.length > 0 ? (
              <p className="text-xs text-blue-700 mt-1">
                En cours : {uploadingNames[uploadingNames.length - 1]}
              </p>
            ) : null}
          </div>
        </div>
      ) : null}

      {err ? (
        <p className="text-sm text-red-700 bg-red-50 border border-red-100 rounded-xl px-3 py-2 whitespace-pre-wrap">
          {err}
        </p>
      ) : null}

      <div className="grid sm:grid-cols-2 gap-3">
        <label className="cursor-pointer rounded-2xl border-2 border-dashed border-blue-300 bg-blue-50/40 hover:bg-blue-50 px-4 py-8 text-center transition">
          <ImagePlus className="w-8 h-8 text-blue-600 mx-auto mb-2" />
          <span className="block text-sm font-semibold text-blue-700">
            {loading ? "Envoi en cours…" : "Ajouter plusieurs photos"}
          </span>
          <span className="text-xs text-slate-500">JPG, PNG, WEBP · compression auto</span>
          <input
            type="file"
            accept="image/*"
            multiple
            className="hidden"
            disabled={loading}
            onChange={(e) => {
              if (e.target.files) void uploadFiles(e.target.files);
              e.target.value = "";
            }}
          />
        </label>
        <label className="cursor-pointer rounded-2xl border-2 border-dashed border-violet-300 bg-violet-50/40 hover:bg-violet-50 px-4 py-8 text-center transition">
          <Video className="w-8 h-8 text-violet-600 mx-auto mb-2" />
          <span className="block text-sm font-semibold text-violet-700">
            {loading ? "Envoi en cours…" : "Ajouter des vidéos"}
          </span>
          <span className="text-xs text-slate-500">MP4 · nécessite Storage Firebase</span>
          <input
            type="file"
            accept="video/*"
            multiple
            className="hidden"
            disabled={loading}
            onChange={(e) => {
              if (e.target.files) void uploadFiles(e.target.files);
              e.target.value = "";
            }}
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
        <p className="text-sm text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-xl px-3 py-2">
          {publishMsg}
        </p>
      ) : null}
      <button
        type="button"
        disabled={loading || publishing}
        onClick={() => void publishNow()}
        className="w-full rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold py-3 disabled:opacity-50"
      >
        {publishing ? "Publication…" : "Publier l'annonce"}
      </button>

      <div>
        <p className="text-xs font-semibold text-slate-600 mb-2">Photos ({imageCount})</p>
        <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
          {images.map((p) => (
            <div key={p.id} className="relative rounded-xl overflow-hidden border bg-slate-50 aspect-square">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={p.url} alt="" className="w-full h-full object-cover" />
              <button
                type="button"
                onClick={() => remove(p.id)}
                className="absolute top-1 right-1 text-[10px] bg-red-600 text-white px-1.5 py-0.5 rounded"
              >
                Suppr.
              </button>
            </div>
          ))}
          {Array.from({ length: Math.min(emptyPhotoSlots, 6) }).map((_, i) => (
            <label
              key={`empty-p-${i}`}
              className="aspect-square rounded-xl border-2 border-dashed border-slate-200 flex flex-col items-center justify-center text-slate-400 text-[10px] cursor-pointer hover:border-blue-300"
            >
              <ImagePlus className="w-5 h-5 mb-1 opacity-50" />
              Case photo
              <input
                type="file"
                accept="image/*"
                multiple
                className="hidden"
                disabled={loading}
                onChange={(e) => {
                  if (e.target.files) void uploadFiles(e.target.files);
                  e.target.value = "";
                }}
              />
            </label>
          ))}
        </div>
      </div>

      <div>
        <p className="text-xs font-semibold text-slate-600 mb-2">Vidéos ({videoCount})</p>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          {videos.map((p) => (
            <div key={p.id} className="relative rounded-xl overflow-hidden border bg-slate-50 aspect-video">
              <video src={p.url} className="w-full h-full object-cover" controls muted />
              <button
                type="button"
                onClick={() => remove(p.id)}
                className="absolute top-1 right-1 text-[10px] bg-red-600 text-white px-1.5 py-0.5 rounded"
              >
                Suppr.
              </button>
            </div>
          ))}
          {Array.from({ length: Math.min(emptyVideoSlots, 2) }).map((_, i) => (
            <label
              key={`empty-v-${i}`}
              className="aspect-video rounded-xl border-2 border-dashed border-slate-200 flex flex-col items-center justify-center text-slate-400 text-[10px] cursor-pointer hover:border-violet-300"
            >
              <Video className="w-5 h-5 mb-1 opacity-50" />
              Case vidéo
              <input
                type="file"
                accept="video/*"
                multiple
                className="hidden"
                disabled={loading}
                onChange={(e) => {
                  if (e.target.files) void uploadFiles(e.target.files);
                  e.target.value = "";
                }}
              />
            </label>
          ))}
        </div>
      </div>
    </div>
  );
}
