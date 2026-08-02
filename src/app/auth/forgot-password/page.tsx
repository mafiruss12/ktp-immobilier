"use client";

import { useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    const supabase = createClient();
    const redirectTo = `${window.location.origin}/auth/reset-password`;
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim().toLowerCase(), {
      redirectTo,
    });
    setLoading(false);
    if (error) {
      setError(error.message);
      return;
    }
    setSent(true);
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-900 via-blue-950 to-slate-900 p-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <Link href="/" className="inline-block">
            <img src="/brand/logo.svg" alt="KTP" className="w-14 h-14 rounded-2xl mx-auto mb-3 shadow-lg" />
          </Link>
          <h1 className="text-2xl font-bold text-white">Mot de passe oublié</h1>
          <p className="text-blue-200/80 text-sm mt-1">Recevez un lien de réinitialisation</p>
        </div>

        <div className="bg-white/10 backdrop-blur-xl border border-white/20 rounded-3xl p-8">
          {sent ? (
            <div className="text-center space-y-3">
              <div className="text-4xl">✉️</div>
              <p className="text-white font-medium">E-mail envoyé</p>
              <p className="text-blue-200/80 text-sm">
                Si un compte existe pour <strong className="text-white">{email}</strong>, vous recevrez un lien pour choisir un nouveau mot de passe.
              </p>
              <p className="text-xs text-blue-200/50">Vérifiez aussi les spams.</p>
              <Link href="/auth/login" className="inline-block mt-4 text-orange-400 hover:text-orange-300 text-sm font-medium">
                ← Retour à la connexion
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <label className="block text-sm font-medium text-blue-100 mb-1.5">Email du compte</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl bg-white/10 border border-white/20 text-white placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-orange-400"
                  placeholder="votre@email.com"
                />
              </div>
              {error && (
                <div className="text-sm text-red-300 bg-red-500/20 border border-red-400/30 rounded-xl px-4 py-3">{error}</div>
              )}
              <button
                type="submit"
                disabled={loading}
                className="w-full py-3.5 rounded-xl bg-gradient-to-r from-orange-500 to-orange-600 text-white font-semibold hover:from-orange-600 hover:to-orange-700 disabled:opacity-60"
              >
                {loading ? "Envoi..." : "Envoyer le lien"}
              </button>
              <p className="text-center text-sm text-blue-200/70">
                <Link href="/auth/login" className="text-orange-400 hover:text-orange-300">Retour connexion</Link>
              </p>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
