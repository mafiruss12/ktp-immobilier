"use client";

import { useState } from "react";
import { ChevronLeft, ChevronRight, Play, X, ImageIcon, Camera } from "lucide-react";

type Media = { id: string; url: string; type: string };

export function AnnonceGallery({
  items,
  title,
  hero = false,
}: {
  items: Media[];
  title?: string;
  hero?: boolean;
}) {
  const media = items.filter((m) => m.url);
  const [index, setIndex] = useState(0);
  const [lightbox, setLightbox] = useState(false);

  if (media.length === 0) {
    return (
      <div
        className={`relative overflow-hidden ${
          hero
            ? "rounded-none sm:rounded-3xl aspect-[4/3] sm:aspect-[21/9]"
            : "rounded-3xl aspect-[16/10]"
        } bg-gradient-to-br from-slate-800 via-slate-700 to-orange-900/40 flex flex-col items-center justify-center gap-4 text-white`}
      >
        <div className="absolute inset-0 opacity-30 bg-[radial-gradient(circle_at_30%_20%,#f97316,transparent_50%),radial-gradient(circle_at_70%_80%,#3b82f6,transparent_45%)]" />
        <div className="relative z-10 flex flex-col items-center gap-3 px-6 text-center">
          <div className="w-20 h-20 rounded-3xl bg-white/10 backdrop-blur border border-white/20 flex items-center justify-center">
            <Camera className="w-10 h-10 text-white/90" />
          </div>
          <p className="text-lg font-bold">Galerie photo à venir</p>
          <p className="text-sm text-white/70 max-w-sm">
            Aucune image n&apos;a encore été ajoutée pour{" "}
            <span className="text-white font-medium">{title || "ce bien"}</span>.
            Demandez une visite pour voir le logement en vrai.
          </p>
          <div className="flex items-center gap-2 mt-1 text-xs text-white/50">
            <ImageIcon className="w-4 h-4" />
            Photos · Vidéo bientôt disponibles
          </div>
        </div>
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
    <div className="space-y-0">
      <div
        className={`relative overflow-hidden bg-slate-900 ${
          hero
            ? "rounded-none sm:rounded-3xl aspect-[4/3] sm:aspect-[21/9]"
            : "rounded-3xl aspect-[16/10]"
        }`}
      >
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
        <div className="absolute bottom-3 right-3 text-xs font-medium text-white bg-black/55 backdrop-blur-sm px-3 py-1.5 rounded-full">
          {index + 1}/{media.length}
          {isVideo ? " vidéo" : " photo"}
        </div>
      </div>

      {media.length > 1 ? (
        <div className="flex gap-2 overflow-x-auto px-3 sm:px-0 py-3">
          {media.map((m, i) => {
            const v = String(m.type) === "video";
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => setIndex(i)}
                className={`relative shrink-0 w-20 h-16 rounded-xl overflow-hidden border-2 transition ${
                  i === index
                    ? "border-orange-500 ring-2 ring-orange-200"
                    : "border-white/20 opacity-80"
                }`}
              >
                {v ? (
                  <div className="w-full h-full bg-slate-800 flex items-center justify-center text-white">
                    <Play className="w-4 h-4" />
                  </div>
                ) : (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={m.url} alt="" className="w-full h-full object-cover" />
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
