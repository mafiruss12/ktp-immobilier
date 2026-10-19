"use client";

import { useEffect } from "react";

/**
 * Enregistre le SW et force la purge des anciens caches
 * (corrige l'affichage d'anciennes pages dashboard en cache).
 */
export function PwaRegister() {
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (!("serviceWorker" in navigator)) return;

    let cancelled = false;

    (async () => {
      try {
        // Purger anciens caches ktp-immo-*
        if ("caches" in window) {
          const keys = await caches.keys();
          await Promise.all(
            keys
              .filter((k) => k.startsWith("ktp-immo"))
              .map((k) => caches.delete(k))
          );
        }

        const regs = await navigator.serviceWorker.getRegistrations();
        // Réenregistrer sw.js à jour
        for (const reg of regs) {
          await reg.update().catch(() => {});
        }
        if (cancelled) return;
        await navigator.serviceWorker.register("/sw.js?v=4", { updateViaCache: "none" });
      } catch {
        /* ignore */
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  return null;
}
