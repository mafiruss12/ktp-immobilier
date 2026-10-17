"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";

/**
 * Bouton Retour présent sur chaque couche.
 * - Si fallbackHref fourni : lien direct (fiable hors historique)
 * - Sinon : history.back() puis fallback accueil
 */
export function BackButton({
  fallbackHref = "/",
  label = "Retour",
  variant = "light",
  className = "",
}: {
  fallbackHref?: string;
  label?: string;
  variant?: "light" | "dark" | "overlay";
  className?: string;
}) {
  const router = useRouter();

  const styles =
    variant === "overlay"
      ? "inline-flex items-center gap-1.5 rounded-full bg-black/55 text-white backdrop-blur-sm px-3.5 py-2 text-sm font-semibold hover:bg-black/70 shadow"
      : variant === "dark"
        ? "inline-flex items-center gap-1.5 rounded-full bg-white/15 text-white border border-white/25 px-3.5 py-2 text-sm font-semibold hover:bg-white/25"
        : "inline-flex items-center gap-1.5 rounded-full bg-white text-slate-800 border border-slate-200 px-3.5 py-2 text-sm font-semibold hover:bg-slate-50 shadow-sm";

  function onClick(e: React.MouseEvent) {
    e.preventDefault();
    if (typeof window !== "undefined" && window.history.length > 1) {
      router.back();
      return;
    }
    router.push(fallbackHref);
  }

  return (
    <Link
      href={fallbackHref}
      onClick={onClick}
      className={`${styles} ${className}`}
      aria-label={label}
    >
      <span aria-hidden className="text-base leading-none">
        ←
      </span>
      {label}
    </Link>
  );
}
