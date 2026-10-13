import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { PwaRegister } from "@/components/pwa-register";
import { AdSenseScript } from "@/components/ads/adsense-script";
import { AdMobBridge } from "@/components/ads/admob-bridge";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  manifest: "/manifest.webmanifest",
  appleWebApp: { capable: true, title: "KTP Immobilier" },
  title: "KTP Immobilier — Trouver. Visiter. S'installer. | Anyama-Ebimpé, Côte d'Ivoire",
  description:
    "KTP Immobilier : annonces immobilières à Anyama-Ebimpé et en Côte d'Ivoire. Maisons, terrains, appartements à vendre ou à louer. Trouver. Visiter. S'installer.",
  keywords: [
    "immobilier Côte d'Ivoire",
    "Anyama",
    "Ebimpé",
    "maison à vendre Abidjan",
    "location appartement",
    "terrain à vendre",
    "KTP Immobilier",
  ],
  authors: [{ name: "KTP Immobilier" }],
  robots: { index: true, follow: true },
  openGraph: {
    title: "KTP Immobilier — Trouver. Visiter. S'installer.",
    description: "Plateforme immobilière Anyama-Ebimpé, Côte d'Ivoire.",
    url: "https://ktp-immobilier.vercel.app",
    siteName: "KTP Immobilier",
    locale: "fr_FR",
    type: "website",
  },
  alternates: { canonical: "https://ktp-immobilier.vercel.app" },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="fr">
      <body className={`${geistSans.variable} ${geistMono.variable} antialiased min-h-screen bg-background text-foreground`}>
        {children}
        <AdSenseScript />
        <AdMobBridge />
        <PwaRegister />
      </body>
    </html>
  );
}
