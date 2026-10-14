"use client";

import { useEffect, useRef } from "react";
import { adsConfig, isAdSenseConfigured } from "@/lib/ads/config";

type Props = {
  slot: string;
  format?: "auto" | "horizontal" | "rectangle";
  className?: string;
  label?: string;
};

declare global {
  interface Window {
    adsbygoogle?: unknown[];
  }
}

/**
 * Unité AdSense responsive.
 * Sans configuration complète (client ID + slot) → n'affiche RIEN (pas de placeholder).
 */
export function AdUnit({ slot, format = "auto", className = "", label = "Publicité" }: Props) {
  const pushed = useRef(false);

  useEffect(() => {
    if (!isAdSenseConfigured() || !slot || pushed.current) return;
    try {
      (window.adsbygoogle = window.adsbygoogle || []).push({});
      pushed.current = true;
    } catch {
      /* ignore */
    }
  }, [slot]);

  // Jamais de message technique visible pour les visiteurs
  if (!isAdSenseConfigured() || !slot) {
    return null;
  }

  return (
    <div className={`overflow-hidden ${className}`}>
      <p className="text-[10px] uppercase tracking-wide text-slate-400 mb-1">{label}</p>
      <ins
        className="adsbygoogle"
        style={{ display: "block" }}
        data-ad-client={adsConfig.adsenseClientId}
        data-ad-slot={slot}
        data-ad-format={format}
        data-full-width-responsive="true"
      />
    </div>
  );
}
