"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Shield, Download, Globe, Smartphone, Check, AlertTriangle } from "lucide-react";

export default function ParametresPage() {
  const [profile, setProfile] = useState<{
    full_name: string; email: string; phone: string | null; role: string; agent_code: string | null;
  } | null>(null);
  const [factors, setFactors] = useState<{ id: string; friendly_name?: string; status: string; factor_type: string }[]>([]);
  const [mfaStep, setMfaStep] = useState<"idle" | "enrolling" | "verify">("idle");
  const [qr, setQr] = useState("");
  const [secret, setSecret] = useState("");
  const [factorId, setFactorId] = useState("");
  const [code, setCode] = useState("");
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");
  const [backupLoading, setBackupLoading] = useState(false);
  const [domain, setDomain] = useState("");

  async function load() {
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    const { data } = await supabase.from("profiles").select("*").eq("id", user.id).single();
    setProfile(data);

    const { data: f } = await supabase.auth.mfa.listFactors();
    const all = [...(f?.totp || []), ...(f?.phone || [])];
    setFactors(all.map((x) => ({
      id: x.id,
      friendly_name: x.friendly_name,
      status: x.status,
      factor_type: x.factor_type,
    })));
  }

  useEffect(() => {
    load();
    try {
      const d = localStorage.getItem("ktp_custom_domain");
      if (d) setDomain(d);
    } catch {}
  }, []);

  async function startMfa() {
    setErr("");
    setMsg("");
    setMfaStep("enrolling");
    const supabase = createClient();
    const { data, error } = await supabase.auth.mfa.enroll({
      factorType: "totp",
      friendlyName: "KTP Admin Authenticator",
    });
    if (error) {
      setErr(error.message);
      setMfaStep("idle");
      return;
    }
    setFactorId(data.id);
    setQr(data.totp.qr_code);
    setSecret(data.totp.secret);
    setMfaStep("verify");
  }

  async function verifyMfa() {
    setErr("");
    const supabase = createClient();
    const { data: challenge, error: cErr } = await supabase.auth.mfa.challenge({ factorId });
    if (cErr) { setErr(cErr.message); return; }

    const { error } = await supabase.auth.mfa.verify({
      factorId,
      challengeId: challenge.id,
      code: code.trim(),
    });
    if (error) {
      setErr(error.message);
      return;
    }
    setMsg("2FA activée avec succès. Conservez votre application d'authentification.");
    setMfaStep("idle");
    setCode("");
    load();
  }

  async function removeMfa(id: string) {
    if (!confirm("Désactiver la double authentification ?")) return;
    const supabase = createClient();
    const { error } = await supabase.auth.mfa.unenroll({ factorId: id });
    if (error) setErr(error.message);
    else {
      setMsg("2FA désactivée.");
      load();
    }
  }

  async function downloadBackup() {
    setBackupLoading(true);
    setErr("");
    try {
      const res = await fetch("/api/backup");
      if (!res.ok) {
        const j = await res.json();
        setErr(j.error || "Erreur sauvegarde");
        setBackupLoading(false);
        return;
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `ktp-backup-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      setMsg("Sauvegarde téléchargée.");
    } catch {
      setErr("Impossible de télécharger la sauvegarde.");
    }
    setBackupLoading(false);
  }

  function saveDomain() {
    try {
      localStorage.setItem("ktp_custom_domain", domain.trim());
      setMsg("Domaine enregistré localement. Suivez les étapes DNS ci-dessous sur Vercel.");
    } catch {
      setErr("Impossible d'enregistrer.");
    }
  }

  if (!profile) return <div className="text-slate-500">Chargement...</div>;

  const isAdmin = profile.role === "SUPER_ADMIN";
  const hasMfa = factors.some((f) => f.status === "verified");

  return (
    <div className="max-w-2xl space-y-6">
      <h1 className="text-2xl font-bold text-slate-900">Paramètres</h1>

      {(msg || err) && (
        <div className={`rounded-xl px-4 py-3 text-sm ${err ? "bg-red-50 text-red-700 border border-red-200" : "bg-emerald-50 text-emerald-700 border border-emerald-200"}`}>
          {err || msg}
        </div>
      )}

      {/* Profile */}
      <div className="bg-white rounded-2xl border p-6 space-y-3">
        <h2 className="font-semibold text-slate-900">Profil</h2>
        <div className="grid sm:grid-cols-2 gap-3 text-sm">
          <div>
            <p className="text-xs text-slate-500 uppercase">Nom</p>
            <p className="font-medium">{profile.full_name}</p>
          </div>
          <div>
            <p className="text-xs text-slate-500 uppercase">Email</p>
            <p className="font-medium">{profile.email}</p>
          </div>
          <div>
            <p className="text-xs text-slate-500 uppercase">Rôle</p>
            <p className="font-medium">{profile.role}</p>
          </div>
          {profile.agent_code && (
            <div>
              <p className="text-xs text-slate-500 uppercase">Code</p>
              <p className="font-medium">{profile.agent_code}</p>
            </div>
          )}
        </div>
      </div>

      {/* 2FA */}
      <div className="bg-white rounded-2xl border p-6 space-y-4">
        <div className="flex items-center gap-2">
          <Shield className="w-5 h-5 text-blue-600" />
          <h2 className="font-semibold text-slate-900">Double authentification (2FA)</h2>
        </div>
        <p className="text-sm text-slate-500">
          Sécurisez votre compte avec une application (Google Authenticator, Authy, etc.).
          {isAdmin && " Fortement recommandé pour le Super Admin."}
        </p>

        {hasMfa ? (
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-sm text-emerald-700 bg-emerald-50 rounded-xl px-3 py-2">
              <Check className="w-4 h-4" /> 2FA active
            </div>
            {factors.filter((f) => f.status === "verified").map((f) => (
              <div key={f.id} className="flex items-center justify-between text-sm border rounded-xl px-3 py-2">
                <span className="flex items-center gap-2">
                  <Smartphone className="w-4 h-4" /> {f.friendly_name || f.factor_type}
                </span>
                <button type="button" onClick={() => removeMfa(f.id)} className="text-red-600 text-xs hover:underline">
                  Désactiver
                </button>
              </div>
            ))}
          </div>
        ) : mfaStep === "idle" ? (
          <button type="button" onClick={startMfa}
            className="px-4 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-medium hover:bg-blue-700">
            Activer la 2FA
          </button>
        ) : mfaStep === "verify" ? (
          <div className="space-y-4">
            <p className="text-sm text-slate-600">Scannez ce QR code avec votre application d&apos;authentification :</p>
            {qr && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={qr} alt="QR 2FA" className="w-48 h-48 mx-auto border rounded-xl" />
            )}
            <p className="text-xs text-slate-500 text-center">
              Ou saisissez manuellement : <code className="bg-slate-100 px-1 rounded">{secret}</code>
            </p>
            <div>
              <label className="text-sm font-medium">Code à 6 chiffres</label>
              <input value={code} onChange={(e) => setCode(e.target.value)} maxLength={6} inputMode="numeric"
                className="mt-1 w-full px-4 py-2.5 rounded-xl border outline-none focus:ring-2 focus:ring-blue-500 tracking-widest text-center text-lg"
                placeholder="000000" />
            </div>
            <div className="flex gap-2">
              <button type="button" onClick={() => setMfaStep("idle")} className="flex-1 py-2.5 rounded-xl border text-sm">Annuler</button>
              <button type="button" onClick={verifyMfa} className="flex-1 py-2.5 rounded-xl bg-orange-500 text-white text-sm font-medium">
                Vérifier et activer
              </button>
            </div>
          </div>
        ) : (
          <p className="text-sm text-slate-500">Préparation...</p>
        )}
      </div>

      {/* Backups - admin only */}
      {isAdmin && (
        <div className="bg-white rounded-2xl border p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Download className="w-5 h-5 text-emerald-600" />
            <h2 className="font-semibold text-slate-900">Sauvegardes</h2>
          </div>
          <p className="text-sm text-slate-500">
            Téléchargez une sauvegarde complète (JSON) de toutes les données métier :
            biens, propriétaires, visites, finances, messages, etc.
          </p>
          <div className="flex items-start gap-2 text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>
              Sur le plan Free Supabase, les backups automatiques quotidiens ne sont pas inclus.
              Téléchargez régulièrement (ex. chaque semaine) et stockez le fichier en lieu sûr.
              Sur un plan Pro, activez aussi les backups dans le dashboard Supabase.
            </span>
          </div>
          <button type="button" onClick={downloadBackup} disabled={backupLoading}
            className="px-4 py-2.5 rounded-xl bg-emerald-600 text-white text-sm font-medium hover:bg-emerald-700 disabled:opacity-50">
            {backupLoading ? "Génération..." : "Télécharger la sauvegarde"}
          </button>
        </div>
      )}

      {/* Custom domain - admin only */}
      {isAdmin && (
        <div className="bg-white rounded-2xl border p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Globe className="w-5 h-5 text-violet-600" />
            <h2 className="font-semibold text-slate-900">Domaine personnalisé</h2>
          </div>
          <p className="text-sm text-slate-500">
            Actuellement : <code className="bg-slate-100 px-1 rounded text-xs">ktp-immobilier.vercel.app</code>
          </p>
          <div>
            <label className="text-sm font-medium">Votre domaine (ex. ktp-immobilier.ci)</label>
            <div className="flex gap-2 mt-1">
              <input value={domain} onChange={(e) => setDomain(e.target.value)}
                placeholder="www.ktp-immobilier.ci"
                className="flex-1 px-4 py-2.5 rounded-xl border outline-none focus:ring-2 focus:ring-blue-500 text-sm" />
              <button type="button" onClick={saveDomain}
                className="px-4 py-2.5 rounded-xl border text-sm font-medium hover:bg-slate-50">
                Enregistrer
              </button>
            </div>
          </div>
          <div className="text-sm text-slate-600 space-y-2 bg-slate-50 rounded-xl p-4">
            <p className="font-medium text-slate-800">Étapes pour activer le domaine :</p>
            <ol className="list-decimal list-inside space-y-1 text-xs">
              <li>Achetez un domaine (ex. Namecheap, OVH, ou registrar .ci)</li>
              <li>Ouvrez <a href="https://vercel.com/mafiruss123-2238s-projects/ktp-immobilier/settings/domains" target="_blank" rel="noreferrer" className="text-blue-600 underline">Vercel → Domains</a></li>
              <li>Ajoutez votre domaine (ex. <code>ktp-immobilier.ci</code>)</li>
              <li>Chez votre registrar, créez les enregistrements DNS indiqués par Vercel (A / CNAME)</li>
              <li>Attendez la validation SSL (quelques minutes à 48h)</li>
            </ol>
          </div>
        </div>
      )}
    </div>
  );
}
