"use client";

import Script from "next/script";
import { adsConfig, isAdSenseConfigured } from "@/lib/ads/config";

/**
 * Charge le script Google AdSense (validation propriété + affichage pubs).
 * client = ca-pub-8982638228327611
 */
export function AdSenseScript() {
  if (!isAdSenseConfigured()) return null;
  const client = adsConfig.adsenseClientId;
  return (
    <Script
      id="adsense-init"
      async
      strategy="afterInteractive"
      src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(client)}`}
      crossOrigin="anonymous"
    />
  );
}
