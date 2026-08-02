import Link from "next/link";

export default function Home() {
  return (
    <div className="min-h-screen flex flex-col">
      {/* Header */}
      <header className="border-b border-border bg-white/95 backdrop-blur sticky top-0 z-50">
        <div className="container-app flex h-16 items-center justify-between">
          <Link href="/" className="flex items-center gap-2 hover:opacity-90 transition">
            <div className="h-9 w-9 rounded-lg bg-primary flex items-center justify-center text-white font-bold text-sm">
              KTP
            </div>
            <div>
              <span className="font-semibold text-lg text-primary">KTP Immobilier</span>
              <p className="text-xs text-muted-foreground hidden sm:block">Trouver. Visiter. S&apos;installer.</p>
            </div>
          </Link>
          <nav className="flex items-center gap-3">
            <Link
              href="/annonces"
              className="text-sm font-medium text-foreground hover:text-primary transition"
            >
              Annonces
            </Link>
            <Link
              href="/auth/login"
              className="text-sm font-medium px-4 py-2 rounded-lg border border-border hover:bg-muted transition"
            >
              Connexion
            </Link>
            <Link
              href="/auth/register"
              className="text-sm font-medium px-4 py-2 rounded-lg bg-accent text-white hover:bg-orange-600 transition"
            >
              S&apos;inscrire
            </Link>
          </nav>
        </div>
      </header>

      {/* Hero */}
      <main className="flex-1">
        <section className="relative overflow-hidden bg-gradient-to-br from-blue-50 via-white to-green-50 py-16 sm:py-24">
          <div className="container-app text-center">
            <h1 className="text-3xl sm:text-5xl font-bold tracking-tight text-primary mb-4">
              Trouver. Visiter. S&apos;installer.
            </h1>
            <p className="text-lg sm:text-xl text-muted-foreground max-w-2xl mx-auto mb-8">
              La plateforme immobilière de confiance à Anyama-Ebimpé.
              Agents terrain, annonces vérifiées, visites organisées.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link
                href="/annonces"
                className="inline-flex items-center justify-center px-8 py-3 rounded-xl bg-primary text-white font-semibold hover:bg-blue-800 transition shadow-lg shadow-blue-500/20"
              >
                Voir les annonces
              </Link>
              <Link
                href="/auth/register"
                className="inline-flex items-center justify-center px-8 py-3 rounded-xl bg-white border-2 border-primary text-primary font-semibold hover:bg-blue-50 transition"
              >
                Créer un compte
              </Link>
            </div>
          </div>
        </section>

        {/* Features */}
        <section className="py-16 bg-white">
          <div className="container-app">
            <h2 className="text-2xl font-bold text-center mb-12 text-primary">
              Pourquoi KTP Immobilier ?
            </h2>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-8">
              {[
                {
                  title: "Annonces contrôlées",
                  desc: "Chaque bien est vérifié par l'administrateur avant publication.",
                  icon: "✓",
                },
                {
                  title: "Agents terrain",
                  desc: "Réseau d'agents locaux pour prospection et accompagnement.",
                  icon: "📍",
                },
                {
                  title: "Visites organisées",
                  desc: "Demandez une visite, un agent vous est assigné rapidement.",
                  icon: "📅",
                },
                {
                  title: "Messagerie sécurisée",
                  desc: "Communication uniquement liée aux visites et biens.",
                  icon: "💬",
                },
                {
                  title: "Carte GPS",
                  desc: "Localisez les biens et planifiez vos tournées.",
                  icon: "🗺️",
                },
                {
                  title: "IA intégrée",
                  desc: "Génération d'annonces et assistance intelligente.",
                  icon: "🤖",
                },
              ].map((f) => (
                <div
                  key={f.title}
                  className="p-6 rounded-2xl border border-border bg-card hover:shadow-md transition"
                >
                  <div className="text-3xl mb-3">{f.icon}</div>
                  <h3 className="font-semibold text-lg mb-2">{f.title}</h3>
                  <p className="text-muted-foreground text-sm">{f.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Zone */}
        <section className="py-12 bg-muted/50">
          <div className="container-app text-center">
            <p className="text-sm uppercase tracking-wider text-muted-foreground mb-2">
              Zone de lancement
            </p>
            <p className="text-xl font-semibold text-primary">
              Anyama-Ebimpé, Côte d&apos;Ivoire
            </p>
            <p className="text-muted-foreground mt-2">
              Fondé par KEVIN TECH PRO
            </p>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-border py-8 bg-white">
        <div className="container-app flex flex-col sm:flex-row justify-between items-center gap-4 text-sm text-muted-foreground">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-primary">KTP Immobilier</span>
            <span>© {new Date().getFullYear()}</span>
          </div>
          <p>Compte admin : KTP-ADMIN-001</p>
        </div>
      </footer>
    </div>
  );
}
