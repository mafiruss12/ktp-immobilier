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
 * N'affiche rien dans le dashboard pro — à placer uniquement sur pages publiques.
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

  if (!isAdSenseConfigured() || !slot) {
    if (!adsConfig.showPlaceholder) return null;
    return (
      <div
        className={`rounded-xl border border-dashed border-slate-300 bg-slate-50 text-slate-400 text-xs flex items-center justify-center min-h-[90px] px-3 ${className}`}
        aria-hidden
      >
        Zone pub AdSense — configurez NEXT_PUBLIC_ADSENSE_CLIENT_ID et le slot
      </div>
    );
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
