"use client";

import { useEffect } from "react";
import { adsConfig, isAdMobConfigured } from "@/lib/ads/config";

/**
 * Pont AdMob pour future app Capacitor / Kotlin.
 * Sur le web pur : no-op.
 * Sur APK : le plugin natif lit NEXT_PUBLIC_ADMOB_* et affiche les bannières.
 */
export function AdMobBridge() {
  useEffect(() => {
    if (typeof window === "undefined") return;
    // Expose config pour le bridge natif (Capacitor)
    (window as unknown as { __KTP_ADMOB__?: object }).__KTP_ADMOB__ = {
      configured: isAdMobConfigured(),
      appIdAndroid: adsConfig.admobAppIdAndroid,
      appIdIos: adsConfig.admobAppIdIos,
      bannerUnit: adsConfig.admobUnits.banner,
      interstitialUnit: adsConfig.admobUnits.interstitial,
    };
  }, []);
  return null;
}
