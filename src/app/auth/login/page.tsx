"use client";

import { BackButton } from "@/components/ui/back-button";
import { FormEvent, useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, Loader2 } from "lucide-react";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPwd, setShowPwd] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [csrf, setCsrf] = useState("");

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const r = await fetch("/api/auth/login", { credentials: "include" });
        const j = await r.json().catch(() => ({}));
        if (!cancelled && j.csrf) setCsrf(String(j.csrf));
      } catch {
        /* ignore */
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const headers: Record<string, string> = { "Content-Type": "application/json" };
      if (csrf) headers["x-csrf-token"] = csrf;
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers,
        credentials: "include",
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
    <div className="relative min-h-screen relative flex items-center justify-center px-4 py-10 overflow-hidden">
      <div className="absolute top-4 left-4 z-20"><BackButton fallbackHref="/" label="Retour" /></div>

      <div className="absolute inset-0 bg-gradient-to-br from-blue-950 via-slate-900 to-orange-950" />
      <div className="absolute -top-24 -left-24 w-96 h-96 rounded-full bg-blue-500/20 blur-3xl animate-pulse" />
      <div
        className="absolute -bottom-24 -right-24 w-96 h-96 rounded-full bg-orange-500/20 blur-3xl animate-pulse"
        style={{ animationDelay: "1s" }}
      />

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
            <h1 className="text-xl font-bold text-slate-900">Connexion</h1>
            <p className="text-sm text-slate-500 mt-1">Accédez à votre espace KTP Immobilier</p>
          </div>

          {error ? (
            <p className="text-sm text-red-600 bg-red-50 border border-red-100 p-2.5 rounded-xl">{error}</p>
          ) : null}

          <label className="block text-sm">
            <span className="text-slate-600">E-mail</span>
            <input
              type="email"
              required
              autoComplete="email"
              className="mt-1 w-full border rounded-xl px-3 py-2.5"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="vous@email.com"
            />
          </label>

          <label className="block text-sm">
            <span className="text-slate-600">Mot de passe</span>
            <div className="relative mt-1">
              <input
                type={showPwd ? "text" : "password"}
                required
                autoComplete="current-password"
                className="w-full border rounded-xl px-3 py-2.5 pr-10"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              <button
                type="button"
                className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 p-1"
                onClick={() => setShowPwd((v) => !v)}
                tabIndex={-1}
              >
                {showPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </label>

          <div className="flex justify-end">
            <Link href="/auth/reset-password" className="text-sm text-blue-600 hover:underline">
              Mot de passe oublié ?
            </Link>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-blue-600 text-white py-2.5 font-medium disabled:opacity-60 flex items-center justify-center gap-2"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
            Se connecter
          </button>

          <p className="text-center text-sm text-slate-500">
            Pas encore de compte ?{" "}
            <Link href="/auth/register" className="text-blue-600 font-medium hover:underline">
              S&apos;inscrire
            </Link>
          </p>
        </form>
      </div>
    </div>
  );
}
