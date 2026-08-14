"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";

type Doc = { id: string; doc_type: string; url: string | null; status: string; created_at: string };

export default function KycPage() {
  const [docs, setDocs] = useState<Doc[]>([]);
  const [kycStatus, setKycStatus] = useState("NOT_STARTED");
  const [url, setUrl] = useState("");
  const [docType, setDocType] = useState("CNI");
  const [error, setError] = useState("");
  const [ok, setOk] = useState("");

  async function load() {
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    const { data: p } = await supabase.from("investor_profiles").select("kyc_status").eq("user_id", user.id).maybeSingle();
    if (p) setKycStatus(p.kyc_status);
    const { data: d } = await supabase
      .from("kyc_documents")
      .select("id, doc_type, url, status, created_at")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false });
    setDocs((d as Doc[]) || []);
  }

  useEffect(() => {
    load();
  }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setOk("");
    if (!url.trim()) {
      setError("Indiquez une URL de document (upload Storage ou lien sécurisé).");
      return;
    }
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    await supabase.from("investor_profiles").upsert(
      { user_id: user.id, kyc_status: "PENDING", updated_at: new Date().toISOString() },
      { onConflict: "user_id" }
    );
    const { error: err } = await supabase.from("kyc_documents").insert({
      user_id: user.id,
      doc_type: docType,
      url: url.trim(),
      status: "PENDING",
    });
    if (err) {
      setError(err.message);
      return;
    }
    setOk("Document soumis — validation manuelle par KTP.");
    setUrl("");
    await load();
  }

  return (
    <div className="max-w-lg space-y-6">
      <div>
        <Link href="/dashboard/investisseur" className="text-sm text-blue-600 hover:underline">
          ← Espace investisseur
        </Link>
        <h1 className="text-xl font-bold mt-2">KYC simplifié</h1>
        <p className="text-sm text-slate-500">Statut global : {kycStatus}</p>
        <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-xl p-2 mt-2">
          CNI + selfie. Traitement manuel. Données personnelles : usage vérification identité uniquement.
          Pas de paiement tant que le mode réglementaire n&apos;est pas AUTHORIZED.
        </p>
      </div>
      <form onSubmit={submit} className="bg-white border rounded-2xl p-5 space-y-3">
        <select value={docType} onChange={(e) => setDocType(e.target.value)} className="w-full border rounded-xl px-3 py-2">
          <option value="CNI">CNI / pièce d&apos;identité</option>
          <option value="SELFIE">Selfie</option>
          <option value="OTHER">Autre</option>
        </select>
        <input
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          placeholder="URL du fichier (image)"
          className="w-full border rounded-xl px-3 py-2"
        />
        <button type="submit" className="w-full py-2.5 rounded-xl bg-blue-600 text-white text-sm font-medium">
          Soumettre
        </button>
        {error && <p className="text-xs text-red-600">{error}</p>}
        {ok && <p className="text-xs text-emerald-600">{ok}</p>}
      </form>
      <div className="bg-white border rounded-2xl divide-y">
        {docs.map((d) => (
          <div key={d.id} className="p-3 text-sm flex justify-between">
            <span>
              {d.doc_type} — {d.status}
            </span>
            {d.url && (
              <a href={d.url} target="_blank" rel="noreferrer" className="text-blue-600 text-xs">
                Voir
              </a>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
