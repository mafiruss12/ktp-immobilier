"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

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
    <div className="min-h-screen flex items-center justify-center bg-slate-50 px-4">
      <form onSubmit={onSubmit} className="w-full max-w-md rounded-2xl border bg-white p-6 space-y-4">
        <h1 className="text-xl font-bold">Créer un compte</h1>
        {error ? <p className="text-sm text-red-600">{error}</p> : null}
        <input className="w-full border rounded-xl px-3 py-2" placeholder="Nom complet" value={fullName} onChange={(e) => setFullName(e.target.value)} />
        <input className="w-full border rounded-xl px-3 py-2" type="email" required placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} />
        <input className="w-full border rounded-xl px-3 py-2" type="password" required placeholder="Mot de passe" value={password} onChange={(e) => setPassword(e.target.value)} />
        <button disabled={loading} className="w-full rounded-xl bg-blue-600 text-white py-2.5 font-medium">
          {loading ? "Création…" : "S'inscrire"}
        </button>
        <Link href="/auth/login" className="text-sm text-blue-600">Déjà un compte ?</Link>
      </form>
    </div>
  );
}
