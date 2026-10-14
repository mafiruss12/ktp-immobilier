import Link from "next/link";
import { AdUnit } from "@/components/ads/ad-unit";
import { adsConfig } from "@/lib/ads/config";
import { PAYS_DEFAUT } from "@/lib/locations-ci";

const SOCIAL = {
  facebook: process.env.NEXT_PUBLIC_FACEBOOK_URL || "",
  instagram: process.env.NEXT_PUBLIC_INSTAGRAM_URL || "",
  whatsapp: process.env.NEXT_PUBLIC_WHATSAPP_URL || "",
  tiktok: process.env.NEXT_PUBLIC_TIKTOK_URL || "",
};

const SECTIONS = [
  {
    href: "/annonces",
    title: "Je cherche une maison",
    desc: "Parcourez les annonces vérifiées partout en Côte d'Ivoire. Filtrez par ville, quartier ou village.",
    cta: "Voir les annonces",
    accent: "from-orange-500 to-amber-500",
    icon: "🏠",
  },
  {
    href: "/auth/register",
    title: "Je suis propriétaire",
    desc: "Publiez votre bien, suivez les demandes de visite et confiez la gestion à nos agents terrain.",
    cta: "Publier mon bien",
    accent: "from-blue-600 to-indigo-600",
    icon: "🔑",
  },
  {
    href: "/invest",
    title: "Je cherche à investir",
    desc: "Découvrez les projets immobiliers et les opportunités d'investissement avec KTP Invest.",
    cta: "Voir les projets",
    accent: "from-emerald-500 to-teal-600",
    icon: "📈",
  },
] as const;

export default function Home() {
  return (
    <div className="min-h-screen flex flex-col">
      <header className="border-b border-border bg-white/95 backdrop-blur sticky top-0 z-50">
        <div className="container-app flex h-16 items-center justify-between">
          <Link href="/" className="flex items-center gap-2 hover:opacity-90 transition">
            <img src="/brand/logo.svg" alt="KTP Immobilier" className="h-10 w-10 rounded-xl shadow-sm" />
            <div>
              <span className="font-semibold text-lg text-primary">KTP Immobilier</span>
              <p className="text-xs text-muted-foreground hidden sm:block">Toute la Côte d&apos;Ivoire</p>
            </div>
          </Link>
          <nav className="flex items-center gap-2 sm:gap-3">
            <Link href="/annonces" className="text-sm font-medium text-foreground hover:text-primary transition px-2">
              Annonces
            </Link>
            <Link href="/invest" className="text-sm font-medium text-foreground hover:text-primary transition px-2 hidden sm:inline">
              Investir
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
        <section className="relative overflow-hidden min-h-[55vh] sm:min-h-[60vh] flex items-center py-14 sm:py-20">
          <div
            className="absolute inset-0 bg-cover bg-center bg-no-repeat"
            style={{ backgroundImage: "url('/brand/banner.jpg')" }}
          />
          <div className="absolute inset-0 bg-gradient-to-b from-slate-900/75 via-blue-950/70 to-slate-900/80" />
          <div className="relative z-10 container-app text-center">
            <div className="inline-flex items-center gap-2 mb-6 px-4 py-1.5 rounded-full bg-white/10 backdrop-blur border border-white/20">
              <span className="text-sm text-white/90 font-medium">{PAYS_DEFAUT} · Villes, quartiers & villages</span>
            </div>
            <h1 className="text-3xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-white mb-4 drop-shadow-lg">
              Trouver. Visiter. S&apos;installer.
            </h1>
            <p className="text-lg sm:text-xl text-blue-100/90 max-w-2xl mx-auto mb-8 drop-shadow">
              La plateforme immobilière pour toute la Côte d&apos;Ivoire.
              Annonces vérifiées, agents terrain, visites organisées.
            </p>
          </div>
        </section>

        {/* Trois parcours */}
        <section className="py-12 sm:py-16 bg-slate-50 -mt-8 relative z-20">
          <div className="container-app">
            <h2 className="text-xl sm:text-2xl font-bold text-center text-primary mb-2">
              Que souhaitez-vous faire ?
            </h2>
            <p className="text-center text-muted-foreground mb-8 text-sm sm:text-base">
              Choisissez votre parcours — simple et clair
            </p>
            <div className="grid md:grid-cols-3 gap-5 sm:gap-6">
              {SECTIONS.map((s) => (
                <Link
                  key={s.href + s.title}
                  href={s.href}
                  className="group rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm hover:shadow-xl transition hover:-translate-y-0.5"
                >
                  <div
                    className={`inline-flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br ${s.accent} text-2xl shadow-md mb-4`}
                  >
                    {s.icon}
                  </div>
                  <h3 className="text-lg sm:text-xl font-bold text-slate-900 mb-2 group-hover:text-primary transition">
                    {s.title}
                  </h3>
                  <p className="text-sm text-slate-600 mb-5 leading-relaxed">{s.desc}</p>
                  <span className="inline-flex items-center text-sm font-semibold text-orange-600 group-hover:gap-2 gap-1 transition-all">
                    {s.cta} <span aria-hidden>→</span>
                  </span>
                </Link>
              ))}
            </div>
          </div>
        </section>

        <div className="container-app py-4">
          <AdUnit slot={adsConfig.slots.homeBanner} format="horizontal" />
        </div>

        <section className="py-14 bg-white">
          <div className="container-app">
            <h2 className="text-2xl font-bold text-center text-primary mb-10">Pourquoi KTP Immobilier ?</h2>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {[
                { title: "Annonces vérifiées", desc: "Chaque bien est validé avant publication.", icon: "✅" },
                { title: "Toute la Côte d'Ivoire", desc: "Abidjan, Bouaké, Yamoussoukro, San-Pédro et bien plus — villes, quartiers et villages.", icon: "🇨🇮" },
                { title: "Agents terrain", desc: "Réseau d'agents locaux pour prospection et accompagnement.", icon: "📍" },
                { title: "Visites organisées", desc: "Demandez une visite, un agent vous est assigné rapidement.", icon: "📅" },
                { title: "Propriétaires & investisseurs", desc: "Publiez votre bien ou explorez des projets avec KTP Invest.", icon: "💼" },
                { title: "Filtres précis", desc: "Recherchez par pays, ville, quartier ou village.", icon: "🔎" },
              ].map((item) => (
                <div key={item.title} className="rounded-2xl border border-slate-100 bg-slate-50/80 p-6">
                  <div className="text-2xl mb-3">{item.icon}</div>
                  <h3 className="font-semibold text-slate-900 mb-1">{item.title}</h3>
                  <p className="text-sm text-slate-600">{item.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="py-12 bg-primary text-white">
          <div className="container-app text-center">
            <p className="text-sm uppercase tracking-wider text-blue-200 mb-2">Couverture</p>
            <p className="text-xl sm:text-2xl font-semibold">Côte d&apos;Ivoire — du quartier au village</p>
            <p className="text-blue-100 mt-2 text-sm max-w-xl mx-auto">
              Anyama-Ebimpé reste une zone active, avec l&apos;ensemble du pays désormais accessible sur la plateforme.
            </p>
          </div>
        </section>
      </main>

      <footer className="border-t border-border py-10 bg-white">
        <div className="container-app flex flex-col items-center gap-5 text-sm text-muted-foreground">
          <div className="flex items-center gap-2">
            <img src="/brand/logo.svg" alt="" className="w-8 h-8 rounded-lg" />
            <span className="font-semibold text-primary text-base">KTP Immobilier</span>
          </div>
          <p className="text-center">Trouver. Visiter. S&apos;installer. — {PAYS_DEFAUT}</p>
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
