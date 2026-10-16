"use client";

import { FormEvent, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Loader2 } from "lucide-react";

export default function ResetPasswordPage() {
  const [email, setEmail] = useState("");
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setErr("");
    setMsg("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const json = await res.json();
      setLoading(false);
      if (!res.ok) {
        setErr(json.error || "Envoi impossible.");
        return;
      }
      setMsg(json.message || "E-mail envoyé.");
    } catch {
      setLoading(false);
      setErr("Erreur réseau.");
    }
  }

  return (
    <div className="min-h-screen relative flex items-center justify-center px-4 py-10 overflow-hidden">
      <div className="absolute inset-0 bg-gradient-to-br from-blue-950 via-slate-900 to-orange-950" />
      <div className="relative w-full max-w-md">
        <div className="text-center mb-6">
          <Link href="/" className="inline-flex flex-col items-center gap-2">
            <Image
              src="/brand/logo-horizontal.jpg"
              alt="KTP Immobilier"
              width={200}
              height={56}
              className="h-12 w-auto object-contain rounded-lg"
              priority
            />
          </Link>
        </div>
        <form
          onSubmit={onSubmit}
          className="rounded-3xl border border-white/15 bg-white/95 backdrop-blur-md p-7 shadow-2xl space-y-4"
        >
          <div>
            <h1 className="text-xl font-bold text-slate-900">Mot de passe oublié</h1>
            <p className="text-sm text-slate-500 mt-1">
              Entrez votre e-mail : un lien Firebase vous permettra de choisir un nouveau mot de passe.
            </p>
          </div>
          {err ? <p className="text-sm text-red-600 bg-red-50 p-2 rounded-lg">{err}</p> : null}
          {msg ? <p className="text-sm text-emerald-700 bg-emerald-50 p-2 rounded-lg">{msg}</p> : null}
          <label className="block text-sm">
            <span className="text-slate-600">E-mail</span>
            <input
              type="email"
              required
              className="mt-1 w-full border rounded-xl px-3 py-2.5"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="vous@email.com"
            />
          </label>
          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-blue-600 text-white py-2.5 font-medium disabled:opacity-60 flex items-center justify-center gap-2"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
            Envoyer le lien
          </button>
          <p className="text-center text-sm text-slate-500">
            <Link href="/auth/login" className="text-blue-600 hover:underline">
              Retour à la connexion
            </Link>
          </p>
        </form>
      </div>
    </div>
  );
}
