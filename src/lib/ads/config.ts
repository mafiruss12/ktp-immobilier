/**
 * Publicité KTP Immobilier
 * - AdSense = site web (navigateur)
 * - AdMob   = application Android/iOS (APK)
 *
 * Renseigner les variables d'environnement Vercel / .env.local
 */

export const adsConfig = {
  /** Ex: ca-pub-1234567890123456 */
  adsenseClientId: process.env.NEXT_PUBLIC_ADSENSE_CLIENT_ID || "",
  /** Unités AdSense (slots numériques fournis par la console) */
  slots: {
    homeBanner: process.env.NEXT_PUBLIC_ADSENSE_SLOT_HOME || "",
    annoncesBanner: process.env.NEXT_PUBLIC_ADSENSE_SLOT_ANNONCES || "",
    annonceDetail: process.env.NEXT_PUBLIC_ADSENSE_SLOT_DETAIL || "",
    sidebar: process.env.NEXT_PUBLIC_ADSENSE_SLOT_SIDEBAR || "",
  },
  /** AdMob App ID Android : ca-app-pub-xxxx~yyyy */
  admobAppIdAndroid: process.env.NEXT_PUBLIC_ADMOB_APP_ID_ANDROID || "",
  /** AdMob App ID iOS */
  admobAppIdIos: process.env.NEXT_PUBLIC_ADMOB_APP_ID_IOS || "",
  /** Unités AdMob (bannière / interstitiel) */
  admobUnits: {
    banner: process.env.NEXT_PUBLIC_ADMOB_BANNER_UNIT || "",
    interstitial: process.env.NEXT_PUBLIC_ADMOB_INTERSTITIAL_UNIT || "",
  },
  /** Afficher un placeholder si les IDs ne sont pas encore configurés */
  showPlaceholder: process.env.NEXT_PUBLIC_ADS_PLACEHOLDER !== "0",
};

export function isAdSenseConfigured() {
  return Boolean(adsConfig.adsenseClientId && adsConfig.adsenseClientId.startsWith("ca-pub-"));
}

export function isAdMobConfigured() {
  return Boolean(
    adsConfig.admobAppIdAndroid.startsWith("ca-app-pub-") ||
      adsConfig.admobAppIdIos.startsWith("ca-app-pub-")
  );
}
