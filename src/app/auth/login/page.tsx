"use client";

import { useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";

export default function LoginPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirect = searchParams.get("redirect") || "/dashboard";
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [mfaCode, setMfaCode] = useState("");
  const [needsMfa, setNeedsMfa] = useState(false);
  const [factorId, setFactorId] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const err = searchParams.get("error");
    if (err === "email_not_verified") {
      setError("Email non vérifié. Validez votre adresse email avant de vous connecter.");
    } else if (err === "account_disabled") {
      setError("Compte désactivé.");
    } else if (err === "forbidden") {
      setError("Accès refusé — droits insuffisants.");
    }
  }, [searchParams]);

  async function handleGoogle() {
    setError("");
    setLoading(true);
    const supabase = createClient();
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(redirect)}`,
        queryParams: { access_type: "offline", prompt: "consent" },
      },
    });
    if (error) {
      setError(error.message);
      setLoading(false);
    }
  }

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    const supabase = createClient();

    if (needsMfa) {
      // Verify TOTP
      const { data: challenge, error: cErr } = await supabase.auth.mfa.challenge({ factorId });
      if (cErr) {
        setError(cErr.message);
        setLoading(false);
        return;
      }
      const { error: vErr } = await supabase.auth.mfa.verify({
        factorId,
        challengeId: challenge.id,
        code: mfaCode.trim(),
      });
      setLoading(false);
      if (vErr) {
        setError("Code 2FA incorrect.");
        return;
      }
      router.push(redirect);
      router.refresh();
      return;
    }

    // Login sécurisé : rate-limit + email vérifié côté serveur (pas seulement client)
    const res = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: email.trim().toLowerCase(), password }),
    });
    const payload = await res.json().catch(() => ({}));
    if (!res.ok) {
      setLoading(false);
      setError(payload.error || "Connexion impossible.");
      return;
    }

    // Firebase : session déjà en cookies httpOnly côté serveur
    if (payload?.provider === "firebase") {
      setLoading(false);
      router.push(redirect);
      router.refresh();
      return;
    }

    // Supabase legacy : MFA éventuelle
    try {
      await supabase.auth.getSession();
      const { data: aal } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
      if (aal && aal.currentLevel === "aal1" && aal.nextLevel === "aal2") {
        const { data: factors } = await supabase.auth.mfa.listFactors();
        const totp = factors?.totp?.find((f) => f.status === "verified");
        if (totp) {
          setFactorId(totp.id);
          setNeedsMfa(true);
          setLoading(false);
          return;
        }
      }
    } catch {
      /* ignore MFA si Supabase down */
    }

    setLoading(false);
    router.push(redirect);
    router.refresh();
  }

  return (
    <div className="min-h-screen flex relative overflow-hidden bg-gradient-to-br from-slate-900 via-blue-950 to-slate-900">
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-40 -left-40 w-96 h-96 bg-blue-500/30 rounded-full blur-3xl animate-pulse" />
        <div className="absolute top-1/3 -right-20 w-80 h-80 bg-orange-500/20 rounded-full blur-3xl animate-pulse" style={{ animationDelay: "1s" }} />
        <div className="absolute -bottom-32 left-1/3 w-72 h-72 bg-emerald-500/20 rounded-full blur-3xl animate-pulse" style={{ animationDelay: "2s" }} />
      </div>

      <div className="relative z-10 flex-1 flex items-center justify-center p-4">
        <div className="w-full max-w-md">
          <div className="text-center mb-8 animate-fade-in-up">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-br from-blue-500 to-blue-700 text-white font-bold text-xl shadow-lg shadow-blue-500/40 mb-4">
              KTP
            </div>
            <h1 className="text-2xl font-bold text-white tracking-tight">KTP Immobilier</h1>
            <p className="text-blue-200/80 text-sm mt-1">Trouver. Visiter. S&apos;installer.</p>
          </div>

          <div className="bg-white/10 backdrop-blur-xl border border-white/20 rounded-3xl p-8 shadow-2xl">
            <h2 className="text-xl font-semibold text-white mb-6 text-center">
              {needsMfa ? "Vérification 2FA" : "Connexion"}
            </h2>

            <form onSubmit={handleLogin} className="space-y-5">
              {!needsMfa ? (
                <>
                  <div>
                    <label className="block text-sm font-medium text-blue-100 mb-1.5">Email</label>
                    <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)}
                      placeholder="votre@email.com"
                      className="w-full px-4 py-3 rounded-xl bg-white/10 border border-white/20 text-white placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-orange-400 transition" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-blue-100 mb-1.5">Mot de passe</label>
                    <input type="password" required value={password} onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full px-4 py-3 rounded-xl bg-white/10 border border-white/20 text-white placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-orange-400 transition" />
                  </div>
                </>
              ) : (
                <div>
                  <label className="block text-sm font-medium text-blue-100 mb-1.5">
                    Code de l&apos;application d&apos;authentification
                  </label>
                  <input type="text" required value={mfaCode} onChange={(e) => setMfaCode(e.target.value)}
                    maxLength={6} inputMode="numeric" placeholder="000000"
                    className="w-full px-4 py-3 rounded-xl bg-white/10 border border-white/20 text-white placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-orange-400 transition tracking-widest text-center text-xl" />
                  <p className="text-xs text-blue-200/60 mt-2 text-center">
                    Ouvrez Google Authenticator ou Authy
                  </p>
                </div>
              )}

              {error && (
                <div className="text-sm text-red-300 bg-red-500/20 border border-red-400/30 rounded-xl px-4 py-3">
                  {error}
                </div>
              )}

              {!needsMfa && (
                <div className="text-right">
                  <Link href="/auth/forgot-password" className="text-sm text-orange-400 hover:text-orange-300">
                    Mot de passe oublié ?
                  </Link>
                </div>
              )}
              <button type="submit" disabled={loading}
                className="w-full py-3.5 rounded-xl bg-gradient-to-r from-orange-500 to-orange-600 text-white font-semibold hover:from-orange-600 hover:to-orange-700 transition shadow-lg shadow-orange-500/30 disabled:opacity-60">
                {loading ? "..." : needsMfa ? "Valider le code" : "Se connecter"}
              </button>

              {needsMfa && (
                <button type="button" onClick={() => { setNeedsMfa(false); setMfaCode(""); }}
                  className="w-full text-sm text-blue-200/70 hover:text-white">
                  ← Retour
                </button>
              )}
            </form>

            {!needsMfa && (
              <>
                <div className="relative my-6">
                  <div className="absolute inset-0 flex items-center">
                    <div className="w-full border-t border-white/20" />
                  </div>
                  <div className="relative flex justify-center text-xs uppercase">
                    <span className="bg-transparent px-3 text-blue-200/60">ou</span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleGoogle}
                  disabled={loading}
                  className="w-full py-3.5 rounded-xl bg-white text-slate-800 font-semibold hover:bg-blue-50 transition shadow-lg flex items-center justify-center gap-3 disabled:opacity-60"
                >
                  <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden>
                    <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.3 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.1 8 3l5.7-5.7C34.2 6.1 29.4 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.5-.4-3.5z"/>
                    <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 16.1 19 13 24 13c3.1 0 5.8 1.1 8 3l5.7-5.7C34.2 6.1 29.4 4 24 4 16.3 4 9.6 8.3 6.3 14.7z"/>
                    <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.3 35.3 26.8 36 24 36c-5.3 0-9.7-3.3-11.3-8H6.2C9.6 37.7 16.3 44 24 44z"/>
                    <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.1-4.1 5.5l.1.1 6.2 5.2C39.2 36.3 44 30.5 44 24c0-1.3-.1-2.5-.4-3.5z"/>
                  </svg>
                  Continuer avec Google
                </button>
                <p className="mt-6 text-center text-sm text-blue-200/70">
                  Pas encore de compte ?{" "}
                  <Link href="/auth/register" className="text-orange-400 hover:text-orange-300 font-medium">
                    S&apos;inscrire
                  </Link>
                </p>
              </>
            )}
          </div>
        </div>
      </div>

      <style jsx global>{`
        @keyframes fade-in-up {
          from { opacity: 0; transform: translateY(24px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .animate-fade-in-up { animation: fade-in-up 0.6s ease-out both; }
      `}</style>
    </div>
  );
}
