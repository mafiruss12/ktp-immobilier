"use client";

import { BackButton } from "@/components/ui/back-button";
import { FormEvent, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Loader2, Home, Building2, TrendingUp, Check } from "lucide-react";

type Intent = "CLIENT" | "PROPRIETAIRE" | "INVESTISSEUR";

const INTENTS: {
  id: Intent;
  title: string;
  desc: string;
  icon: typeof Home;
}[] = [
  {
    id: "CLIENT",
    title: "Je cherche une maison",
    desc: "Annonces, visites, chat avec les agents",
    icon: Home,
  },
  {
    id: "PROPRIETAIRE",
    title: "Je suis propriétaire",
    desc: "Publier des biens, suivre les demandes de visite",
    icon: Building2,
  },
  {
    id: "INVESTISSEUR",
    title: "Je veux investir",
    desc: "Projets KTP Invest, suivi et KYC",
    icon: TrendingUp,
  },
];

export default function RegisterPage() {
  const router = useRouter();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [intent, setIntent] = useState<Intent>("CLIENT");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    if (!fullName.trim()) {
      setError("Indiquez votre nom complet.");
      return;
    }
    setLoading(true);
    const res = await fetch("/api/auth/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email,
        password,
        full_name: fullName.trim(),
        role: intent,
        intent,
      }),
    });
    const json = await res.json().catch(() => ({}));
    setLoading(false);
    if (!res.ok) {
      setError(json.error || "Inscription impossible.");
      return;
    }
    router.push("/dashboard?welcome=1");
    router.refresh();
  }

  return (
    <div className="relative min-h-screen flex items-center justify-center px-4 py-10 overflow-hidden">
      <div className="absolute top-4 left-4 z-20">
        <BackButton fallbackHref="/" label="Retour" />
      </div>
      <div className="absolute inset-0 bg-gradient-to-br from-blue-950 via-slate-900 to-orange-950" />
      <div className="relative w-full max-w-lg">
        <div className="text-center mb-6">
          <Image
            src="/brand/logo-horizontal.jpg"
            alt="KTP"
            width={200}
            height={56}
            className="h-12 w-auto mx-auto rounded-lg"
            priority
          />
        </div>
        <form
          onSubmit={onSubmit}
          className="rounded-3xl border border-white/15 bg-white/95 p-7 shadow-2xl space-y-5"
        >
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Créer un compte</h1>
            <p className="text-sm text-slate-500 mt-1">
              Choisissez votre profil pour un espace adapté
            </p>
          </div>

          {error ? (
            <p className="text-sm text-red-700 bg-red-50 p-3 rounded-xl">{error}</p>
          ) : null}

          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              1. Votre objectif
            </p>
            <div className="grid gap-2">
              {INTENTS.map((opt) => {
                const Icon = opt.icon;
                const active = intent === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setIntent(opt.id)}
                    className={`text-left rounded-2xl border-2 px-4 py-3 flex gap-3 transition ${
                      active
                        ? "border-blue-600 bg-blue-50 shadow-sm"
                        : "border-slate-200 bg-white hover:border-slate-300"
                    }`}
                  >
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                        active ? "bg-blue-600 text-white" : "bg-slate-100 text-slate-600"
                      }`}
                    >
                      <Icon className="w-5 h-5" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-slate-900 flex items-center gap-2">
                        {opt.title}
                        {active ? <Check className="w-4 h-4 text-blue-600" /> : null}
                      </p>
                      <p className="text-xs text-slate-500 mt-0.5">{opt.desc}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-3">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              2. Vos identifiants
            </p>
            <input
              className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5"
              placeholder="Nom complet"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              autoComplete="name"
              required
            />
            <input
              className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5"
              type="email"
              required
              placeholder="Email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
            />
            <input
              className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5"
              type="password"
              required
              placeholder="Mot de passe (min. 6)"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="new-password"
              minLength={6}
            />
          </div>

          <button
            disabled={loading}
            className="w-full rounded-xl bg-blue-600 hover:bg-blue-500 text-white py-3 font-semibold flex items-center justify-center gap-2 disabled:opacity-60"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" /> Création…
              </>
            ) : (
              "Créer mon espace"
            )}
          </button>
          <Link href="/auth/login" className="block text-center text-sm text-blue-600">
            Déjà un compte ? Se connecter
          </Link>
        </form>
      </div>
    </div>
  );
}
