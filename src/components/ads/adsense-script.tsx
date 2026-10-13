"use client";

import Script from "next/script";
import { adsConfig, isAdSenseConfigured } from "@/lib/ads/config";

/** Charge le script Google AdSense une seule fois (pages publiques). */
export function AdSenseScript() {
  if (!isAdSenseConfigured()) return null;
  const client = adsConfig.adsenseClientId;
  return (
    <Script
      id="adsense-init"
      async
      strategy="afterInteractive"
      src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${client}`}
      crossOrigin="anonymous"
    />
  );
}
