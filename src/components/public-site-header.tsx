import Link from "next/link";
import { getPublicSession } from "@/lib/firebase/public-session";
import { PublicLogoutButton } from "@/components/public-logout-button";

type Props = {
  variant?: "dark" | "light";
  subtitle?: string;
  active?: "home" | "annonces" | "invest";
};

/**
 * En-tête pages publiques : Connexion/S'inscrire OU état connecté (nom + Mon espace + Déconnexion).
 */
export async function PublicSiteHeader({
  variant = "dark",
  subtitle = "Toute la Côte d'Ivoire",
  active,
}: Props) {
  const session = await getPublicSession();
  const isDark = variant === "dark";

  const bar = isDark
    ? "border-b border-white/10 bg-slate-950/90 backdrop-blur-xl sticky top-0 z-50"
    : "border-b border-slate-200 bg-white/95 backdrop-blur sticky top-0 z-50";
  const title = isDark ? "text-white" : "text-slate-900";
  const sub = isDark ? "text-slate-400" : "text-slate-500";
  const linkIdle = isDark
    ? "text-slate-300 hover:text-white hover:bg-white/5"
    : "text-slate-600 hover:text-slate-900 hover:bg-slate-100";
  const linkActive = isDark ? "text-white bg-white/10" : "text-slate-900 bg-slate-100";
  const outline = isDark
    ? "border border-white/15 text-white hover:bg-white/10"
    : "border border-slate-200 text-slate-700 hover:bg-slate-50";

  return (
    <header className={bar}>
      {session ? (
        <div
          className={`text-center text-xs sm:text-sm py-1.5 px-3 ${
            isDark
              ? "bg-emerald-500/15 text-emerald-200 border-b border-emerald-500/20"
              : "bg-emerald-50 text-emerald-800 border-b border-emerald-100"
          }`}
        >
          Connecté en tant que <strong>{session.displayName}</strong>
          {session.email && session.email !== "connecte@ktp.local" ? (
            <span className="opacity-80"> · {session.email}</span>
          ) : null}
          {" · "}
          <Link href="/dashboard" className="underline font-medium hover:opacity-90">
            Ouvrir mon espace
          </Link>
        </div>
      ) : null}

      <div className="container-app max-w-6xl mx-auto px-4 flex h-16 items-center justify-between gap-3">
        <Link href="/" className="flex items-center gap-2.5 hover:opacity-90 transition min-w-0">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/brand/logo.svg"
            alt="KTP Immobilier"
            className="h-9 w-9 sm:h-10 sm:w-10 rounded-xl shadow-lg shadow-orange-500/20 shrink-0"
          />
          <div className="min-w-0">
            <span className={`font-semibold text-base sm:text-lg tracking-tight ${title}`}>
              KTP Immobilier
            </span>
            <p className={`text-[10px] sm:text-[11px] truncate ${sub}`}>{subtitle}</p>
          </div>
        </Link>

        <nav className="flex items-center gap-1 sm:gap-2 text-sm">
          <Link
            href="/annonces"
            className={`hidden sm:inline px-2.5 py-1.5 rounded-lg font-medium transition ${
              active === "annonces" ? linkActive : linkIdle
            }`}
          >
            Annonces
          </Link>
          <Link
            href="/invest"
            className={`hidden sm:inline px-2.5 py-1.5 rounded-lg font-medium transition ${
              active === "invest" ? linkActive : linkIdle
            }`}
          >
            Investir
          </Link>

          {session ? (
            <>
              <span
                className={`hidden md:inline text-xs max-w-[120px] truncate px-2 font-medium ${title}`}
                title={session.email}
              >
                {session.displayName}
              </span>
              <Link
                href="/dashboard"
                className="text-sm font-medium px-3 sm:px-4 py-2 rounded-xl bg-gradient-to-r from-orange-500 to-amber-500 text-white hover:from-orange-600 hover:to-amber-600 transition shadow-md shadow-orange-500/20"
              >
                Mon espace
              </Link>
              <PublicLogoutButton
                className={`text-sm font-medium px-3 py-2 rounded-xl transition ${outline}`}
              />
            </>
          ) : (
            <>
              <Link
                href="/auth/login"
                className={`text-sm font-medium px-3 sm:px-4 py-2 rounded-xl transition ${outline}`}
              >
                Connexion
              </Link>
              <Link
                href="/auth/register"
                className="text-sm font-medium px-3 sm:px-4 py-2 rounded-xl bg-gradient-to-r from-orange-500 to-amber-500 text-white hover:from-orange-600 hover:to-amber-600 transition shadow-md shadow-orange-500/20"
              >
                S&apos;inscrire
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
