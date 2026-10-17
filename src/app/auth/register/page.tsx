"use client";

import { BackButton } from "@/components/ui/back-button";
import { FormEvent, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";

export default function RegisterPage() {
  const router = useRouter();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    const res = await fetch("/api/auth/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password, full_name: fullName }),
    });
    const json = await res.json();
    setLoading(false);
    if (!res.ok) {
      setError(json.error || "Inscription impossible.");
      return;
    }
    router.push("/dashboard");
    router.refresh();
  }

  return (
    <div className="relative min-h-screen relative flex items-center justify-center px-4 py-10 overflow-hidden">
      <div className="absolute top-4 left-4 z-20"><BackButton fallbackHref="/" label="Retour" /></div>

      <div className="absolute inset-0 bg-gradient-to-br from-blue-950 via-slate-900 to-orange-950" />
      <div className="relative w-full max-w-md">
        <div className="text-center mb-6">
          <Image src="/brand/logo-horizontal.jpg" alt="KTP" width={200} height={56} className="h-12 w-auto mx-auto rounded-lg" priority />
        </div>
        <form onSubmit={onSubmit} className="rounded-3xl border border-white/15 bg-white/95 p-7 shadow-2xl space-y-4">
          <h1 className="text-2xl font-bold text-slate-900">Créer un compte</h1>
          {error ? <p className="text-sm text-red-700 bg-red-50 p-3 rounded-xl">{error}</p> : null}
          <input className="w-full border rounded-xl px-3.5 py-2.5" placeholder="Nom complet" value={fullName} onChange={(e) => setFullName(e.target.value)} />
          <input className="w-full border rounded-xl px-3.5 py-2.5" type="email" required placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} />
          <input className="w-full border rounded-xl px-3.5 py-2.5" type="password" required placeholder="Mot de passe (min. 6)" value={password} onChange={(e) => setPassword(e.target.value)} />
          <button disabled={loading} className="w-full rounded-xl bg-blue-600 text-white py-3 font-semibold flex items-center justify-center gap-2">
            {loading ? <><Loader2 className="w-4 h-4 animate-spin" /> Création…</> : "S'inscrire"}
          </button>
          <Link href="/auth/login" className="text-sm text-blue-600">Déjà un compte ? Se connecter</Link>
        </form>
      </div>
    </div>
  );
}
