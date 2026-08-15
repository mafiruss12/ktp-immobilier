"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { validatePasswordStrength, isPasswordBreached } from "@/lib/security/password";

export default function RegisterPage() {
  const router = useRouter();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [phone, setPhone] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  async function handleGoogle() {
    setError("");
    setLoading(true);
    const supabase = createClient();
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent("/dashboard")}`,
        queryParams: { access_type: "offline", prompt: "consent" },
      },
    });
    if (error) {
      setError(error.message);
      setLoading(false);
    }
  }

  async function handleRegister(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);

    const strength = validatePasswordStrength(password);
    if (!strength.ok) {
      setError(strength.reason);
      setLoading(false);
      return;
    }
    if (await isPasswordBreached(password)) {
      setError("Ce mot de passe apparaît dans des fuites de données connues. Choisissez-en un autre.");
      setLoading(false);
      return;
    }

    const supabase = createClient();
    const { data, error } = await supabase.auth.signUp({
      email: email.trim().toLowerCase(),
      password,
      options: {
        emailRedirectTo: `${window.location.origin}/auth/callback?next=/dashboard`,
        data: {
          full_name: fullName,
          role: "CLIENT",
          phone,
        },
      },
    });
    setLoading(false);
    if (error) {
      setError(error.message);
      return;
    }
    // Ne pas envoyer au dashboard sans email vérifié
    if (data.user && !data.session) {
      setSuccess(true); // message UI: vérifier email
      return;
    }
    if (data.session && data.user && !data.user.email_confirmed_at) {
      await supabase.auth.signOut();
      setSuccess(true);
      return;
    }
    setSuccess(true);
  }

  return (
    <div className="min-h-screen flex relative overflow-hidden bg-gradient-to-br from-slate-900 via-blue-950 to-slate-900">
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-40 -right-40 w-96 h-96 bg-emerald-500/25 rounded-full blur-3xl animate-pulse" />
        <div className="absolute bottom-20 -left-20 w-80 h-80 bg-blue-500/25 rounded-full blur-3xl animate-pulse" style={{ animationDelay: "1.5s" }} />
      </div>

      <div className="relative z-10 flex-1 flex items-center justify-center p-4">
        <div className="w-full max-w-md">
          <div className="text-center mb-8">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-br from-blue-500 to-blue-700 text-white font-bold text-xl shadow-lg shadow-blue-500/40 mb-4">
              KTP
            </div>
            <h1 className="text-2xl font-bold text-white">Créer un compte</h1>
            <p className="text-blue-200/80 text-sm mt-1">Inscription client</p>
          </div>

          <div className="bg-white/10 backdrop-blur-xl border border-white/20 rounded-3xl p-8 shadow-2xl">
            {success ? (
              <div className="text-center py-6">
                <div className="text-4xl mb-3">✓</div>
                <p className="text-white font-medium">Vérifiez votre boîte mail pour activer le compte avec succès !</p>
                <p className="text-blue-200/70 text-sm mt-1">Redirection...</p>
              </div>
            ) : (
              <form onSubmit={handleRegister} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-blue-100 mb-1.5">Nom complet</label>
                  <input type="text" required value={fullName} onChange={(e) => setFullName(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl bg-white/10 border border-white/20 text-white placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-orange-400 transition" placeholder="Jean Kouassi" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-blue-100 mb-1.5">Email</label>
                  <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl bg-white/10 border border-white/20 text-white placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-orange-400 transition" placeholder="votre@email.com" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-blue-100 mb-1.5">Téléphone</label>
                  <input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl bg-white/10 border border-white/20 text-white placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-orange-400 transition" placeholder="+225 07 00 00 00 00" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-blue-100 mb-1.5">Mot de passe</label>
                  <input type="password" required minLength={6} value={password} onChange={(e) => setPassword(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl bg-white/10 border border-white/20 text-white placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-orange-400 transition" placeholder="Min. 6 caractères" />
                </div>
                {error && <div className="text-sm text-red-300 bg-red-500/20 border border-red-400/30 rounded-xl px-4 py-3">{error}</div>}
                <button type="submit" disabled={loading}
                  className="w-full py-3.5 rounded-xl bg-gradient-to-r from-orange-500 to-orange-600 text-white font-semibold hover:from-orange-600 hover:to-orange-700 transition shadow-lg shadow-orange-500/30 disabled:opacity-60">
                  {loading ? "Création..." : "Créer mon compte"}
                </button>
              </form>
            )}
            {!success && (
              <>
                <div className="relative my-6">
                  <div className="absolute inset-0 flex items-center">
                    <div className="w-full border-t border-white/20" />
                  </div>
                  <div className="relative flex justify-center text-xs uppercase">
                    <span className="px-3 text-blue-200/60">ou</span>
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
                  S&apos;inscrire avec Google
                </button>
              </>
            )}
            <p className="mt-6 text-center text-sm text-blue-200/70">
              Déjà un compte ?{" "}
              <Link href="/auth/login" className="text-orange-400 hover:text-orange-300 font-medium">Se connecter</Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
