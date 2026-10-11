"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";

export function ParametresForm({
  email,
  initial,
}: {
  email: string;
  initial: { full_name: string; phone: string; role: string; agent_code: string };
}) {
  const router = useRouter();
  const [fullName, setFullName] = useState(initial.full_name);
  const [phone, setPhone] = useState(initial.phone);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(false);

  async function saveProfile(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setMsg("");
    setErr("");
    const res = await fetch("/api/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ full_name: fullName, phone }),
    });
    const json = await res.json();
    setLoading(false);
    if (!res.ok) {
      setErr(json.error || "Erreur");
      return;
    }
    setMsg("Profil enregistré");
    router.refresh();
  }

  async function savePassword(e: FormEvent) {
    e.preventDefault();
    setMsg("");
    setErr("");
    if (newPassword !== confirm) {
      setErr("Les mots de passe ne correspondent pas");
      return;
    }
    setLoading(true);
    const res = await fetch("/api/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ current_password: currentPassword, new_password: newPassword }),
    });
    const json = await res.json();
    setLoading(false);
    if (!res.ok) {
      setErr(json.error || "Erreur");
      return;
    }
    setMsg("Mot de passe mis à jour");
    setCurrentPassword("");
    setNewPassword("");
    setConfirm("");
  }

  return (
    <div className="space-y-8">
      {msg ? <p className="text-sm text-emerald-700 bg-emerald-50 p-3 rounded-xl">{msg}</p> : null}
      {err ? <p className="text-sm text-red-600 bg-red-50 p-3 rounded-xl">{err}</p> : null}

      <form onSubmit={saveProfile} className="rounded-2xl border bg-white p-5 space-y-3">
        <h2 className="font-semibold text-slate-900">Profil</h2>
        <p className="text-xs text-slate-500">Email : {email}</p>
        <p className="text-xs text-slate-500">Rôle : {initial.role}{initial.agent_code ? ` · ${initial.agent_code}` : ""}</p>
        <input className="w-full border rounded-xl px-3 py-2" placeholder="Nom complet" value={fullName} onChange={(e) => setFullName(e.target.value)} />
        <input className="w-full border rounded-xl px-3 py-2" placeholder="Téléphone" value={phone} onChange={(e) => setPhone(e.target.value)} />
        <button type="submit" disabled={loading} className="rounded-xl bg-blue-600 text-white px-4 py-2 text-sm font-medium">
          Enregistrer le profil
        </button>
      </form>

      <form onSubmit={savePassword} className="rounded-2xl border bg-white p-5 space-y-3">
        <h2 className="font-semibold text-slate-900">Mot de passe</h2>
        <input type="password" className="w-full border rounded-xl px-3 py-2" placeholder="Mot de passe actuel" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} required />
        <input type="password" className="w-full border rounded-xl px-3 py-2" placeholder="Nouveau mot de passe" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} required />
        <input type="password" className="w-full border rounded-xl px-3 py-2" placeholder="Confirmer" value={confirm} onChange={(e) => setConfirm(e.target.value)} required />
        <button type="submit" disabled={loading} className="rounded-xl bg-slate-900 text-white px-4 py-2 text-sm font-medium">
          Changer le mot de passe
        </button>
      </form>
    </div>
  );
}
