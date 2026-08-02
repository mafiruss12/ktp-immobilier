import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "KTP Immobilier — Trouver. Visiter. S'installer.",
  description: "Plateforme immobilière Anyama-Ebimpé, Côte d'Ivoire. Mise en relation propriétaires et clients via un réseau d'agents terrain.",
  keywords: ["immobilier", "Côte d'Ivoire", "Anyama", "Ebimpé", "location", "vente", "KTP"],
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
      </body>
    </html>
  );
}
