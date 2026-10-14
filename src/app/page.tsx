import Link from "next/link";
import { AdUnit } from "@/components/ads/ad-unit";
import { adsConfig } from "@/lib/ads/config";
import { PAYS_DEFAUT, VILLES_CI } from "@/lib/locations-ci";

const SOCIAL = {
  facebook: process.env.NEXT_PUBLIC_FACEBOOK_URL || "",
  instagram: process.env.NEXT_PUBLIC_INSTAGRAM_URL || "",
  whatsapp: process.env.NEXT_PUBLIC_WHATSAPP_URL || "",
  tiktok: process.env.NEXT_PUBLIC_TIKTOK_URL || "",
};

const SECTIONS = [
  {
    href: "/annonces",
    num: "01",
    title: "Je cherche une maison",
    desc: "Parcourez les annonces vérifiées partout en Côte d'Ivoire. Filtrez par ville, quartier ou village et trouvez le bien qui vous correspond.",
    cta: "Explorer les annonces",
    gradient: "from-orange-500 via-amber-500 to-orange-600",
    ring: "ring-orange-200/60",
    soft: "bg-orange-50",
    text: "text-orange-700",
    border: "border-orange-100",
    points: ["Filtres ville / quartier", "Annonces vérifiées", "Demande de visite"],
  },
  {
    href: "/auth/register",
    num: "02",
    title: "Je suis propriétaire",
    desc: "Publiez votre bien en quelques minutes, suivez les demandes de visite et confiez la gestion terrain à nos agents locaux.",
    cta: "Publier mon bien",
    gradient: "from-blue-600 via-indigo-600 to-blue-700",
    ring: "ring-blue-200/60",
    soft: "bg-blue-50",
    text: "text-blue-700",
    border: "border-blue-100",
    points: ["Publication rapide", "Suivi des visites", "Agents terrain"],
  },
  {
    href: "/invest",
    num: "03",
    title: "Je cherche à investir",
    desc: "Découvrez les projets immobiliers et les opportunités structurées avec KTP Invest — pour bâtir un patrimoine en Côte d'Ivoire.",
    cta: "Voir les projets",
    gradient: "from-emerald-500 via-teal-500 to-emerald-700",
    ring: "ring-emerald-200/60",
    soft: "bg-emerald-50",
    text: "text-emerald-700",
    border: "border-emerald-100",
    points: ["Projets sélectionnés", "Transparence", "Accompagnement"],
  },
] as const;

const FEATURES = [
  {
    title: "Annonces vérifiées",
    desc: "Chaque bien est contrôlé avant d'apparaître en ligne.",
    icon: (
      <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
      </svg>
    ),
    color: "bg-emerald-500",
  },
  {
    title: "Toute la Côte d'Ivoire",
    desc: "Abidjan, Bouaké, San-Pédro, Yamoussoukro… villes, quartiers et villages.",
    icon: (
      <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M15 10.5a3 3 0 11-6 0 3 3 0 016 0z" />
        <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 10.5c0 7.142-7.5 11.25-7.5 11.25S4.5 17.642 4.5 10.5a7.5 7.5 0 1115 0z" />
      </svg>
    ),
    color: "bg-orange-500",
  },
  {
    title: "Agents terrain",
    desc: "Un réseau local pour prospection, visites et suivi propriétaire.",
    icon: (
      <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M15 19.128a9.38 9.38 0 002.625.372 9.337 9.337 0 004.121-.952 4.125 4.125 0 00-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 018.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0111.964-3.07M12 6.375a3.375 3.375 0 11-6.75 0 3.375 3.375 0 016.75 0zm8.25 2.25a2.625 2.625 0 11-5.25 0 2.625 2.625 0 015.25 0z" />
      </svg>
    ),
    color: "bg-blue-600",
  },
  {
    title: "Visites organisées",
    desc: "Demandez une visite : un agent vous est assigné rapidement.",
    icon: (
      <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 012.25-2.25h13.5A2.25 2.25 0 0121 7.5v11.25m-18 0A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75m-18 0v-7.5A2.25 2.25 0 015.25 9h13.5A2.25 2.25 0 0121 11.25v7.5" />
      </svg>
    ),
    color: "bg-indigo-600",
  },
  {
    title: "Propriétaires & investisseurs",
    desc: "Publiez un bien ou explorez des projets avec KTP Invest.",
    icon: (
      <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 18L9 11.25l4.306 4.307a11.95 11.95 0 015.814-5.519l2.74-1.22m0 0l-5.94-2.28m5.94 2.28l-2.28 5.941" />
      </svg>
    ),
    color: "bg-teal-600",
  },
  {
    title: "Filtres précis",
    desc: "Pays, ville, quartier, village — trouvez exactement où chercher.",
    icon: (
      <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M10.5 6h9.75M10.5 6a1.5 1.5 0 11-3 0m3 0a1.5 1.5 0 10-3 0M3.75 6H7.5m3 12h9.75m-9.75 0a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3 0m-3.75 0H7.5m9-6h3.75m-3.75 0a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3 0m-9.75 0h9.75" />
      </svg>
    ),
    color: "bg-rose-500",
  },
];

export default function Home() {
  const topCities = VILLES_CI.slice(0, 8).map((v) => v.nom);

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <header className="border-b border-white/10 bg-slate-950/80 backdrop-blur-xl sticky top-0 z-50">
        <div className="container-app flex h-16 items-center justify-between">
          <Link href="/" className="flex items-center gap-2.5 hover:opacity-90 transition">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/brand/logo.svg" alt="KTP Immobilier" className="h-10 w-10 rounded-xl shadow-lg shadow-orange-500/20" />
            <div>
              <span className="font-semibold text-lg text-white tracking-tight">KTP Immobilier</span>
              <p className="text-[11px] text-slate-400 hidden sm:block">Toute la Côte d&apos;Ivoire</p>
            </div>
          </Link>
          <nav className="flex items-center gap-1.5 sm:gap-2">
            <Link href="/annonces" className="text-sm font-medium text-slate-300 hover:text-white transition px-2.5 py-1.5 rounded-lg hover:bg-white/5">
              Annonces
            </Link>
            <Link href="/invest" className="text-sm font-medium text-slate-300 hover:text-white transition px-2.5 py-1.5 rounded-lg hover:bg-white/5 hidden sm:inline">
              Investir
            </Link>
            <Link href="/auth/login" className="text-sm font-medium px-3 sm:px-4 py-2 rounded-xl border border-white/15 text-white hover:bg-white/10 transition">
              Connexion
            </Link>
            <Link href="/auth/register" className="text-sm font-medium px-3 sm:px-4 py-2 rounded-xl bg-gradient-to-r from-orange-500 to-amber-500 text-white hover:from-orange-600 hover:to-amber-600 transition shadow-lg shadow-orange-500/25">
              S&apos;inscrire
            </Link>
          </nav>
        </div>
      </header>

      <main className="flex-1">
        {/* HERO */}
        <section className="relative overflow-hidden min-h-[72vh] sm:min-h-[78vh] flex items-center py-16 sm:py-24">
          <div
            className="absolute inset-0 bg-cover bg-center bg-no-repeat scale-105"
            style={{ backgroundImage: "url('/brand/banner.jpg')" }}
          />
          <div className="absolute inset-0 bg-gradient-to-br from-slate-950/90 via-blue-950/75 to-orange-950/50" />
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-orange-500/20 via-transparent to-transparent" />
          {/* decorative grid */}
          <div
            className="absolute inset-0 opacity-[0.07]"
            style={{
              backgroundImage:
                "linear-gradient(rgba(255,255,255,.15) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.15) 1px, transparent 1px)",
              backgroundSize: "48px 48px",
            }}
          />

          <div className="relative z-10 container-app text-center max-w-4xl mx-auto">
            <div className="inline-flex items-center gap-2 mb-7 px-4 py-2 rounded-full bg-white/10 backdrop-blur-md border border-white/20 shadow-lg">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-400" />
              </span>
              <span className="text-sm text-white/95 font-medium">
                {PAYS_DEFAUT} · Villes, quartiers & villages
              </span>
            </div>

            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-white mb-5 drop-shadow-2xl leading-[1.1]">
              Trouver. Visiter.
              <br />
              <span className="bg-gradient-to-r from-orange-300 via-amber-200 to-orange-300 bg-clip-text text-transparent">
                S&apos;installer.
              </span>
            </h1>
            <p className="text-base sm:text-xl text-slate-200/90 max-w-2xl mx-auto mb-10 leading-relaxed">
              La plateforme immobilière pour{" "}
              <strong className="text-white font-semibold">toute la Côte d&apos;Ivoire</strong>.
              Annonces vérifiées, agents terrain, visites organisées.
            </p>

            <div className="flex flex-col sm:flex-row gap-3 justify-center">
              <Link
                href="/annonces"
                className="inline-flex items-center justify-center gap-2 px-8 py-3.5 rounded-2xl bg-gradient-to-r from-orange-500 to-amber-500 text-white font-semibold hover:from-orange-600 hover:to-amber-600 transition shadow-xl shadow-orange-500/30"
              >
                Voir les annonces
                <span aria-hidden>→</span>
              </Link>
              <Link
                href="#parcours"
                className="inline-flex items-center justify-center px-8 py-3.5 rounded-2xl bg-white/10 backdrop-blur-md border border-white/25 text-white font-semibold hover:bg-white/20 transition"
              >
                Choisir mon parcours
              </Link>
            </div>
          </div>
        </section>

        {/* 3 PARCOURS */}
        <section id="parcours" className="relative z-20 -mt-10 sm:-mt-14 pb-6">
          <div className="container-app">
            <div className="text-center mb-8 sm:mb-10">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-orange-600 mb-2">
                Votre parcours
              </p>
              <h2 className="text-2xl sm:text-3xl font-bold text-slate-900">
                Que souhaitez-vous faire ?
              </h2>
              <p className="text-slate-500 mt-2 max-w-lg mx-auto text-sm sm:text-base">
                Trois entrées claires — choisissez celle qui vous correspond
              </p>
            </div>

            <div className="grid md:grid-cols-3 gap-5 sm:gap-6">
              {SECTIONS.map((s) => (
                <Link
                  key={s.num}
                  href={s.href}
                  className={`group relative flex flex-col rounded-3xl border ${s.border} bg-white p-6 sm:p-8 shadow-lg shadow-slate-200/60 hover:shadow-2xl hover:shadow-slate-300/50 transition-all duration-300 hover:-translate-y-1 overflow-hidden ring-1 ${s.ring}`}
                >
                  {/* top gradient bar */}
                  <div className={`absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r ${s.gradient}`} />
                  {/* soft glow */}
                  <div className={`absolute -top-16 -right-16 w-40 h-40 rounded-full ${s.soft} opacity-70 blur-2xl group-hover:opacity-100 transition`} />

                  <div className="relative flex items-start justify-between mb-5">
                    <div
                      className={`inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br ${s.gradient} text-white shadow-lg`}
                    >
                      <span className="text-lg font-bold tracking-tight">{s.num}</span>
                    </div>
                    <span className={`text-xs font-semibold uppercase tracking-wider ${s.text} opacity-70`}>
                      Parcours
                    </span>
                  </div>

                  <h3 className="relative text-xl font-bold text-slate-900 mb-3 group-hover:text-slate-950">
                    {s.title}
                  </h3>
                  <p className="relative text-sm text-slate-600 mb-5 leading-relaxed flex-1">
                    {s.desc}
                  </p>

                  <ul className="relative space-y-2 mb-6">
                    {s.points.map((p) => (
                      <li key={p} className="flex items-center gap-2 text-sm text-slate-700">
                        <span className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full ${s.soft} ${s.text}`}>
                          <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                            <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                          </svg>
                        </span>
                        {p}
                      </li>
                    ))}
                  </ul>

                  <span
                    className={`relative inline-flex items-center justify-center gap-2 w-full py-3 rounded-xl bg-gradient-to-r ${s.gradient} text-white text-sm font-semibold shadow-md group-hover:shadow-lg transition`}
                  >
                    {s.cta}
                    <span className="transition-transform group-hover:translate-x-0.5" aria-hidden>
                      →
                    </span>
                  </span>
                </Link>
              ))}
            </div>
          </div>
        </section>

        <div className="container-app py-6">
          <AdUnit slot={adsConfig.slots.homeBanner} format="horizontal" />
        </div>

        {/* VILLES */}
        <section className="py-10 sm:py-12">
          <div className="container-app">
            <div className="rounded-3xl bg-gradient-to-br from-slate-900 via-blue-950 to-slate-900 p-6 sm:p-10 text-white overflow-hidden relative">
              <div className="absolute top-0 right-0 w-64 h-64 bg-orange-500/20 rounded-full blur-3xl" />
              <div className="relative">
                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-orange-300 mb-2">
                  Couverture nationale
                </p>
                <h2 className="text-xl sm:text-2xl font-bold mb-2">Présent dans les grandes villes</h2>
                <p className="text-slate-300 text-sm mb-6 max-w-xl">
                  Abidjan, l&apos;intérieur du pays, les communes et villages — la plateforme s&apos;étend avec vous.
                </p>
                <div className="flex flex-wrap gap-2">
                  {topCities.map((c) => (
                    <Link
                      key={c}
                      href={`/annonces`}
                      className="px-3.5 py-1.5 rounded-full bg-white/10 border border-white/15 text-sm font-medium hover:bg-white/20 transition backdrop-blur"
                    >
                      {c}
                    </Link>
                  ))}
                  <span className="px-3.5 py-1.5 rounded-full bg-orange-500/20 border border-orange-400/30 text-sm font-medium text-orange-200">
                    + quartiers & villages
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* FEATURES */}
        <section className="py-14 sm:py-16 bg-white">
          <div className="container-app">
            <div className="text-center mb-10">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-orange-600 mb-2">
                Avantages
              </p>
              <h2 className="text-2xl sm:text-3xl font-bold text-slate-900">
                Pourquoi KTP Immobilier ?
              </h2>
            </div>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {FEATURES.map((item) => (
                <div
                  key={item.title}
                  className="group rounded-2xl border border-slate-100 bg-slate-50/80 p-6 hover:bg-white hover:shadow-xl hover:border-slate-200 transition-all duration-300"
                >
                  <div className={`inline-flex h-11 w-11 items-center justify-center rounded-xl ${item.color} text-white shadow-md mb-4 group-hover:scale-105 transition`}>
                    {item.icon}
                  </div>
                  <h3 className="font-semibold text-slate-900 mb-1.5 text-base">{item.title}</h3>
                  <p className="text-sm text-slate-600 leading-relaxed">{item.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* CTA FINAL */}
        <section className="py-14 sm:py-16">
          <div className="container-app">
            <div className="relative rounded-3xl overflow-hidden bg-gradient-to-r from-orange-500 via-amber-500 to-orange-600 p-8 sm:p-12 text-center text-white shadow-2xl shadow-orange-500/25">
              <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_20%,rgba(255,255,255,0.25),transparent_50%)]" />
              <div className="relative">
                <h2 className="text-2xl sm:text-3xl font-bold mb-3">Prêt à passer à l&apos;action ?</h2>
                <p className="text-orange-50/95 max-w-xl mx-auto mb-8 text-sm sm:text-base">
                  Cherchez un bien, publiez le vôtre, ou explorez les projets d&apos;investissement — en quelques clics.
                </p>
                <div className="flex flex-col sm:flex-row gap-3 justify-center">
                  <Link
                    href="/annonces"
                    className="inline-flex items-center justify-center px-7 py-3.5 rounded-2xl bg-white text-orange-600 font-semibold hover:bg-orange-50 transition shadow-lg"
                  >
                    Voir les annonces
                  </Link>
                  <Link
                    href="/auth/register"
                    className="inline-flex items-center justify-center px-7 py-3.5 rounded-2xl bg-orange-700/40 border border-white/30 text-white font-semibold hover:bg-orange-700/60 transition"
                  >
                    Créer un compte
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200 py-10 bg-white">
        <div className="container-app flex flex-col items-center gap-5 text-sm text-slate-500">
          <div className="flex items-center gap-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/brand/logo.svg" alt="" className="w-8 h-8 rounded-lg" />
            <span className="font-semibold text-slate-900 text-base">KTP Immobilier</span>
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
