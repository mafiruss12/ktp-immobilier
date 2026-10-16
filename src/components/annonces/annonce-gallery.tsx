"use client";

import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, Play, X } from "lucide-react";

export type MediaItem = {
  id: string;
  url: string;
  type?: string;
};

export function AnnonceGallery({ items }: { items: MediaItem[] }) {
  const media = useMemo(() => {
    const images = items.filter((i) => String(i.type || "image") !== "video");
    const videos = items.filter((i) => String(i.type) === "video");
    return [...videos, ...images];
  }, [items]);

  const [index, setIndex] = useState(0);
  const [lightbox, setLightbox] = useState(false);

  if (media.length === 0) {
    return (
      <div className="mt-6 rounded-2xl border border-dashed p-12 text-center text-slate-400 text-sm">
        Aucune photo ou vidéo pour ce bien
      </div>
    );
  }

  const current = media[Math.min(index, media.length - 1)];
  const isVideo = String(current.type) === "video";

  function prev() {
    setIndex((i) => (i - 1 + media.length) % media.length);
  }
  function next() {
    setIndex((i) => (i + 1) % media.length);
  }

  return (
    <div className="mt-6 space-y-3">
      <div className="relative rounded-2xl overflow-hidden border bg-slate-900 aspect-[16/10] group">
        {isVideo ? (
          <video
            key={current.id}
            src={current.url}
            controls
            playsInline
            className="w-full h-full object-contain bg-black"
          />
        ) : (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={current.url}
            alt=""
            className="w-full h-full object-cover cursor-zoom-in"
            onClick={() => setLightbox(true)}
          />
        )}
        {media.length > 1 ? (
          <>
            <button
              type="button"
              onClick={prev}
              className="absolute left-2 top-1/2 -translate-y-1/2 rounded-full bg-black/50 text-white p-2 hover:bg-black/70"
              aria-label="Précédent"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={next}
              className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full bg-black/50 text-white p-2 hover:bg-black/70"
              aria-label="Suivant"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </>
        ) : null}
        <div className="absolute bottom-2 left-1/2 -translate-x-1/2 text-xs text-white bg-black/50 px-2 py-1 rounded-full">
          {index + 1} / {media.length}
          {isVideo ? " · Vidéo" : " · Photo"}
        </div>
      </div>

      <div className="flex gap-2 overflow-x-auto pb-1">
        {media.map((m, i) => {
          const v = String(m.type) === "video";
          return (
            <button
              key={m.id}
              type="button"
              onClick={() => setIndex(i)}
              className={`relative shrink-0 w-20 h-16 rounded-lg overflow-hidden border-2 ${
                i === index ? "border-blue-600" : "border-transparent opacity-80 hover:opacity-100"
              }`}
            >
              {v ? (
                <div className="w-full h-full bg-slate-800 flex items-center justify-center text-white">
                  <Play className="w-5 h-5" />
                </div>
              ) : (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={m.url} alt="" className="w-full h-full object-cover" />
              )}
            </button>
          );
        })}
      </div>

      {lightbox && !isVideo ? (
        <div
          className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center p-4"
          onClick={() => setLightbox(false)}
        >
          <button
            type="button"
            className="absolute top-4 right-4 text-white rounded-full bg-white/10 p-2"
            onClick={() => setLightbox(false)}
          >
            <X className="w-6 h-6" />
          </button>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={current.url}
            alt=""
            className="max-h-[90vh] max-w-full object-contain"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      ) : null}
    </div>
  );
}
