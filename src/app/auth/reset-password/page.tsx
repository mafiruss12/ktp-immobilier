"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";

export default function ResetPasswordPage() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [ready, setReady] = useState(false);
  const [done, setDone] = useState(false);

  useEffect(() => {
    const supabase = createClient();
    // Session is set from the recovery link hash/query by Supabase client
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session) setReady(true);
      else {
        // Listen for PASSWORD_RECOVERY event
        const { data: { subscription } } = supabase.auth.onAuthStateChange((event) => {
          if (event === "PASSWORD_RECOVERY" || event === "SIGNED_IN") setReady(true);
        });
        // Give a moment for hash parsing
        setTimeout(async () => {
          const { data: { session: s } } = await supabase.auth.getSession();
          if (s) setReady(true);
        }, 800);
        return () => subscription.unsubscribe();
      }
    });
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (password.length < 6) {
      setError("Le mot de passe doit contenir au moins 6 caractères.");
      return;
    }
    if (password !== confirm) {
      setError("Les mots de passe ne correspondent pas.");
      return;
    }
    setLoading(true);
    const supabase = createClient();
    const { error } = await supabase.auth.updateUser({ password });
    setLoading(false);
    if (error) {
      setError(error.message);
      return;
    }
    setDone(true);
    setTimeout(() => {
      router.push("/dashboard");
      router.refresh();
    }, 1500);
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-900 via-blue-950 to-slate-900 p-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <img src="/brand/logo.svg" alt="KTP" className="w-14 h-14 rounded-2xl mx-auto mb-3 shadow-lg" />
          <h1 className="text-2xl font-bold text-white">Nouveau mot de passe</h1>
        </div>

        <div className="bg-white/10 backdrop-blur-xl border border-white/20 rounded-3xl p-8">
          {done ? (
            <div className="text-center text-white">
              <div className="text-4xl mb-2">✓</div>
              <p className="font-medium">Mot de passe mis à jour</p>
              <p className="text-sm text-blue-200/70 mt-1">Redirection...</p>
            </div>
          ) : !ready ? (
            <div className="text-center space-y-3">
              <p className="text-blue-100 text-sm">Vérification du lien...</p>
              <p className="text-xs text-blue-200/60">
                Si rien ne se passe, le lien a peut-être expiré.{" "}
                <Link href="/auth/forgot-password" className="text-orange-400">Demander un nouveau lien</Link>
              </p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-blue-100 mb-1.5">Nouveau mot de passe</label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl bg-white/10 border border-white/20 text-white focus:outline-none focus:ring-2 focus:ring-orange-400"
                  placeholder="••••••••"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-blue-100 mb-1.5">Confirmer</label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={confirm}
                  onChange={(e) => setConfirm(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl bg-white/10 border border-white/20 text-white focus:outline-none focus:ring-2 focus:ring-orange-400"
                  placeholder="••••••••"
                />
              </div>
              {error && (
                <div className="text-sm text-red-300 bg-red-500/20 border border-red-400/30 rounded-xl px-4 py-3">{error}</div>
              )}
              <button
                type="submit"
                disabled={loading}
                className="w-full py-3.5 rounded-xl bg-gradient-to-r from-orange-500 to-orange-600 text-white font-semibold disabled:opacity-60"
              >
                {loading ? "Enregistrement..." : "Enregistrer le mot de passe"}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
