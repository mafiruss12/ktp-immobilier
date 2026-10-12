"use client";

import { FormEvent, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, Home, Loader2 } from "lucide-react";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPwd, setShowPwd] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Connexion impossible.");
        setLoading(false);
        return;
      }
      router.push("/dashboard");
      router.refresh();
    } catch {
      setError("Erreur réseau. Vérifiez votre connexion.");
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen relative flex items-center justify-center px-4 py-10 overflow-hidden">
      {/* Fond animé */}
      <div className="absolute inset-0 bg-gradient-to-br from-blue-950 via-slate-900 to-orange-950" />
      <div className="absolute -top-24 -left-24 w-96 h-96 rounded-full bg-blue-500/20 blur-3xl animate-pulse" />
      <div className="absolute -bottom-24 -right-24 w-96 h-96 rounded-full bg-orange-500/20 blur-3xl animate-pulse" style={{ animationDelay: "1s" }} />

      <div className="relative w-full max-w-md">
        <div className="text-center mb-6">
          <Link href="/" className="inline-flex flex-col items-center gap-2 group">
            <Image
              src="/brand/logo-horizontal.jpg"
              alt="KTP Immobilier"
              width={220}
              height={64}
              className="h-14 w-auto object-contain rounded-lg shadow-lg group-hover:scale-[1.02] transition"
              priority
            />
            <span className="text-blue-100/80 text-xs">Trouver · Visiter · S&apos;installer</span>
          </Link>
        </div>

        <form
          onSubmit={onSubmit}
          className="rounded-3xl border border-white/15 bg-white/95 backdrop-blur-md p-7 shadow-2xl space-y-4"
        >
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Connexion</h1>
            <p className="text-sm text-slate-500 mt-1">Accédez à votre espace KTP Immobilier</p>
          </div>

          {error ? (
            <div className="text-sm text-red-700 bg-red-50 border border-red-100 p-3 rounded-xl">
              {error}
            </div>
          ) : null}

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-slate-600">Email</label>
            <input
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="votre@email.com"
              className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/40 focus:border-blue-500"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-slate-600">Mot de passe</label>
            <div className="relative">
              <input
                type={showPwd ? "text" : "password"}
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 pr-11 text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/40 focus:border-blue-500"
              />
              <button
                type="button"
                onClick={() => setShowPwd((v) => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                aria-label={showPwd ? "Masquer" : "Afficher"}
              >
                {showPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-gradient-to-r from-blue-600 to-blue-700 text-white py-3 font-semibold hover:from-blue-500 hover:to-blue-600 disabled:opacity-60 flex items-center justify-center gap-2 shadow-lg shadow-blue-600/25"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" /> Connexion…
              </>
            ) : (
              "Se connecter"
            )}
          </button>

          <div className="flex justify-between text-sm pt-1">
            <Link href="/auth/register" className="text-blue-600 font-medium hover:underline">
              Créer un compte
            </Link>
            <Link href="/auth/forgot-password" className="text-slate-500 hover:text-slate-800">
              Mot de passe oublié ?
            </Link>
          </div>
        </form>

        <div className="mt-5 flex justify-center gap-4 text-sm">
          <Link href="/" className="inline-flex items-center gap-1.5 text-blue-100/90 hover:text-white">
            <Home className="w-4 h-4" /> Accueil
          </Link>
          <Link href="/annonces" className="text-blue-100/90 hover:text-white">
            Voir les annonces
          </Link>
        </div>
      </div>
    </div>
  );
}
