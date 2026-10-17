"use client";

import { useState } from "react";
import { ChevronLeft, ChevronRight, Play, X, ImageIcon } from "lucide-react";

type Media = { id: string; url: string; type: string };

export function AnnonceGallery({
  items,
  title,
}: {
  items: Media[];
  title?: string;
}) {
  const media = items.filter((m) => m.url);
  const [index, setIndex] = useState(0);
  const [lightbox, setLightbox] = useState(false);

  if (media.length === 0) {
    return (
      <div className="relative rounded-3xl overflow-hidden border border-dashed border-slate-200 bg-gradient-to-br from-slate-100 via-slate-50 to-orange-50 aspect-[16/10] flex flex-col items-center justify-center gap-3">
        <div className="w-16 h-16 rounded-2xl bg-white shadow-sm flex items-center justify-center text-slate-300">
          <ImageIcon className="w-8 h-8" />
        </div>
        <p className="text-sm font-medium text-slate-500">Photos à venir</p>
        <p className="text-xs text-slate-400 max-w-xs text-center px-4">
          Le propriétaire n&apos;a pas encore ajouté de médias pour{" "}
          {title || "ce bien"}. Demandez une visite pour plus de détails.
        </p>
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
    <div className="space-y-3">
      <div className="relative rounded-3xl overflow-hidden bg-slate-900 aspect-[16/10] shadow-lg">
        {isVideo ? (
          <video
            key={current.url}
            src={current.url}
            controls
            playsInline
            className="w-full h-full object-contain bg-black"
          />
        ) : (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={current.url}
            alt={title || ""}
            className="w-full h-full object-cover cursor-zoom-in"
            onClick={() => setLightbox(true)}
          />
        )}
        {media.length > 1 ? (
          <>
            <button
              type="button"
              onClick={prev}
              className="absolute left-3 top-1/2 -translate-y-1/2 rounded-full bg-black/55 text-white p-2.5 hover:bg-black/75 backdrop-blur-sm"
              aria-label="Précédent"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={next}
              className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full bg-black/55 text-white p-2.5 hover:bg-black/75 backdrop-blur-sm"
              aria-label="Suivant"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </>
        ) : null}
        <div className="absolute bottom-3 left-1/2 -translate-x-1/2 text-xs font-medium text-white bg-black/55 backdrop-blur-sm px-3 py-1.5 rounded-full">
          {index + 1} / {media.length}
          {isVideo ? " · Vidéo" : " · Photo"}
        </div>
      </div>

      {media.length > 1 ? (
        <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-thin">
          {media.map((m, i) => {
            const v = String(m.type) === "video";
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => setIndex(i)}
                className={`relative shrink-0 w-24 h-18 rounded-xl overflow-hidden border-2 transition ${
                  i === index
                    ? "border-orange-500 ring-2 ring-orange-200"
                    : "border-transparent opacity-80 hover:opacity-100"
                }`}
              >
                {v ? (
                  <div className="w-full h-full min-h-[4.5rem] bg-slate-800 flex items-center justify-center text-white">
                    <Play className="w-5 h-5" />
                  </div>
                ) : (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={m.url} alt="" className="w-full h-[4.5rem] object-cover" />
                )}
              </button>
            );
          })}
        </div>
      ) : null}

      {lightbox && !isVideo ? (
        <div
          className="fixed inset-0 z-50 bg-black/92 flex items-center justify-center p-4"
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
