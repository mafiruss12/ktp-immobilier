"use client";

import { BackButton } from "@/components/ui/back-button";
import { FormEvent, useState } from "react";
import Link from "next/link";
import { firebaseWebConfig } from "@/lib/firebase/config";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setMsg("");
    setErr("");
    try {
      const res = await fetch(
        `https://identitytoolkit.googleapis.com/v1/accounts:sendOobCode?key=${firebaseWebConfig.apiKey}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ requestType: "PASSWORD_RESET", email }),
        }
      );
      const json = await res.json();
      if (!res.ok) {
        setErr(json?.error?.message || "Envoi impossible.");
        return;
      }
      setMsg("Si un compte existe, un e-mail de réinitialisation a été envoyé.");
    } catch {
      setErr("Erreur réseau.");
    }
  }

  return (
    <div className="relative min-h-screen flex items-center justify-center bg-slate-50 px-4">
      <div className="absolute top-4 left-4 z-20"><BackButton fallbackHref="/auth/login" label="Retour" /></div>

      <form onSubmit={onSubmit} className="w-full max-w-md rounded-2xl border bg-white p-6 space-y-4">
        <h1 className="text-xl font-bold">Mot de passe oublié</h1>
        {msg ? <p className="text-sm text-emerald-600">{msg}</p> : null}
        {err ? <p className="text-sm text-red-600">{err}</p> : null}
        <input className="w-full border rounded-xl px-3 py-2" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email" />
        <button className="w-full rounded-xl bg-blue-600 text-white py-2.5">Envoyer le lien</button>
        <Link href="/auth/login" className="text-sm text-blue-600">Retour connexion</Link>
      </form>
    </div>
  );
}
