import Link from "next/link";
import { AdUnit } from "@/components/ads/ad-unit";
import { adsConfig } from "@/lib/ads/config";

const SOCIAL = {
  facebook: process.env.NEXT_PUBLIC_FACEBOOK_URL || "",
  instagram: process.env.NEXT_PUBLIC_INSTAGRAM_URL || "",
  whatsapp: process.env.NEXT_PUBLIC_WHATSAPP_URL || "",
  tiktok: process.env.NEXT_PUBLIC_TIKTOK_URL || "",
};

export default function Home() {
  const hasSocial = Object.values(SOCIAL).some(Boolean);

  return (
    <div className="min-h-screen flex flex-col">
      <header className="border-b border-border bg-white/95 backdrop-blur sticky top-0 z-50">
        <div className="container-app flex h-16 items-center justify-between">
          <Link href="/" className="flex items-center gap-2 hover:opacity-90 transition">
            <img src="/brand/logo.svg" alt="KTP Immobilier" className="h-10 w-10 rounded-xl shadow-sm" />
            <div>
              <span className="font-semibold text-lg text-primary">KTP Immobilier</span>
              <p className="text-xs text-muted-foreground hidden sm:block">Trouver. Visiter. S&apos;installer.</p>
            </div>
          </Link>
          <nav className="flex items-center gap-2 sm:gap-3">
            <Link href="/annonces" className="text-sm font-medium text-foreground hover:text-primary transition px-2">
              Annonces
            </Link>
            <Link href="/auth/login" className="text-sm font-medium px-3 sm:px-4 py-2 rounded-lg border border-border hover:bg-muted transition">
              Connexion
            </Link>
            <Link href="/auth/register" className="text-sm font-medium px-3 sm:px-4 py-2 rounded-lg bg-accent text-white hover:bg-orange-600 transition">
              S&apos;inscrire
            </Link>
          </nav>
        </div>
      </header>

      <main className="flex-1">
        <section className="relative overflow-hidden min-h-[70vh] sm:min-h-[75vh] flex items-center py-16 sm:py-24">
          <div
            className="absolute inset-0 bg-cover bg-center bg-no-repeat"
            style={{ backgroundImage: "url('/brand/banner.jpg')" }}
          />
          <div className="absolute inset-0 bg-gradient-to-b from-slate-900/75 via-blue-950/70 to-slate-900/80" />
          <div className="relative z-10 container-app text-center">
            <div className="inline-flex items-center gap-2 mb-6 px-4 py-1.5 rounded-full bg-white/10 backdrop-blur border border-white/20">
              <img src="/brand/logo.svg" alt="" className="w-6 h-6 rounded-md" />
              <span className="text-sm text-white/90 font-medium">Anyama-Ebimpé · Côte d&apos;Ivoire</span>
            </div>
            <h1 className="text-3xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-white mb-4 drop-shadow-lg">
              Trouver. Visiter. S&apos;installer.
            </h1>
            <p className="text-lg sm:text-xl text-blue-100/90 max-w-2xl mx-auto mb-8 drop-shadow">
              La plateforme immobilière de confiance à Anyama-Ebimpé.
              Agents terrain, annonces vérifiées, visites organisées.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link
                href="/annonces"
                className="inline-flex items-center justify-center px-8 py-3.5 rounded-xl bg-orange-500 text-white font-semibold hover:bg-orange-600 transition shadow-lg shadow-orange-500/30"
              >
                Voir les annonces
              </Link>
              <Link
                href="/invest"
                className="inline-flex items-center justify-center px-8 py-3.5 rounded-xl bg-white/15 backdrop-blur border border-white/40 text-white font-semibold hover:bg-white/25 transition"
              >
                KTP Invest
              </Link>
              <Link
                href="/auth/register"
                className="inline-flex items-center justify-center px-8 py-3.5 rounded-xl bg-emerald-500/90 text-white font-semibold hover:bg-emerald-600 transition"
              >
                Créer un compte
              </Link>
            </div>
          </div>
        </section>

        <div className="container-app py-6">
          <AdUnit slot={adsConfig.slots.homeBanner} format="horizontal" />
        </div>

        <section className="py-16 bg-white">
          <div className="container-app">
            <h2 className="text-2xl font-bold text-center text-primary mb-10">Pourquoi KTP Immobilier ?</h2>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {[
                { title: "Annonces vérifiées", desc: "Chaque bien est validé avant publication.", icon: "✅" },
                { title: "Agents terrain", desc: "Réseau d'agents locaux pour prospection et accompagnement.", icon: "📍" },
                { title: "Visites organisées", desc: "Demandez une visite, un agent vous est assigné rapidement.", icon: "📅" },
                { title: "Messagerie sécurisée", desc: "Échangez avec votre agent sur la plateforme.", icon: "💬" },
                { title: "Carte GPS", desc: "Localisez les biens et planifiez vos tournées.", icon: "🗺️" },
                { title: "IA intégrée", desc: "Génération d'annonces et automatisations intelligentes.", icon: "🤖" },
              ].map((f) => (
                <div key={f.title} className="p-6 rounded-2xl border border-border bg-card hover:shadow-md transition">
                  <div className="text-3xl mb-3">{f.icon}</div>
                  <h3 className="font-semibold text-lg mb-2">{f.title}</h3>
                  <p className="text-muted-foreground text-sm">{f.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="py-12 bg-muted/50">
          <div className="container-app text-center">
            <p className="text-sm uppercase tracking-wider text-muted-foreground mb-2">Zone de lancement</p>
            <p className="text-xl font-semibold text-primary">Anyama-Ebimpé, Côte d&apos;Ivoire</p>
          </div>
        </section>
      </main>

      <footer className="border-t border-border py-10 bg-white">
        <div className="container-app flex flex-col items-center gap-5 text-sm text-muted-foreground">
          <div className="flex items-center gap-2">
            <img src="/brand/logo.svg" alt="" className="w-8 h-8 rounded-lg" />
            <span className="font-semibold text-primary text-base">KTP Immobilier</span>
          </div>
          <p className="text-center">Trouver. Visiter. S&apos;installer. — Anyama-Ebimpé</p>

          {/* Réseaux sociaux */}
          <div className="flex flex-wrap justify-center gap-3">
            {SOCIAL.facebook ? (
              <a href={SOCIAL.facebook} target="_blank" rel="noreferrer"
                className="px-4 py-2 rounded-xl bg-blue-600 text-white text-sm font-medium hover:bg-blue-700">
                Facebook
              </a>
            ) : (
              <span className="px-4 py-2 rounded-xl bg-slate-100 text-slate-400 text-sm">Facebook bientôt</span>
            )}
            {SOCIAL.instagram ? (
              <a href={SOCIAL.instagram} target="_blank" rel="noreferrer"
                className="px-4 py-2 rounded-xl bg-gradient-to-r from-purple-500 to-pink-500 text-white text-sm font-medium">
                Instagram
              </a>
            ) : (
              <span className="px-4 py-2 rounded-xl bg-slate-100 text-slate-400 text-sm">Instagram bientôt</span>
            )}
            {SOCIAL.whatsapp ? (
              <a href={SOCIAL.whatsapp} target="_blank" rel="noreferrer"
                className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-sm font-medium hover:bg-emerald-700">
                WhatsApp
              </a>
            ) : (
              <span className="px-4 py-2 rounded-xl bg-slate-100 text-slate-400 text-sm">WhatsApp bientôt</span>
            )}
            {SOCIAL.tiktok && (
              <a href={SOCIAL.tiktok} target="_blank" rel="noreferrer"
                className="px-4 py-2 rounded-xl bg-slate-900 text-white text-sm font-medium hover:bg-black">
                TikTok
              </a>
            )}
          </div>

          <p className="text-xs text-slate-400">© {new Date().getFullYear()} KTP Immobilier</p>
        </div>
      </footer>
    </div>
  );
}
