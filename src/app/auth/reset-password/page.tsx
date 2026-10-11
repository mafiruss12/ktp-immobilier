"use client";

import Link from "next/link";

export default function ResetPasswordPage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 px-4">
      <div className="max-w-md rounded-2xl border bg-white p-6 text-center space-y-3">
        <h1 className="text-xl font-bold">Réinitialisation</h1>
        <p className="text-sm text-slate-600">
          Utilisez le lien reçu par e-mail (Firebase). Ensuite reconnectez-vous avec le nouveau mot de passe.
        </p>
        <Link href="/auth/login" className="text-blue-600 text-sm font-medium">Aller à la connexion</Link>
      </div>
    </div>
  );
}
