"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";

type Doc = { id: string; doc_type: string; url: string | null; status: string; created_at: string };

export default function KycPage() {
  const [docs, setDocs] = useState<Doc[]>([]);
  const [kycStatus, setKycStatus] = useState("NOT_STARTED");
  const [url, setUrl] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [docType, setDocType] = useState("CNI");
  const [error, setError] = useState("");
  const [ok, setOk] = useState("");
  const [loading, setLoading] = useState(false);

  async function load() {
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return;
    const { data: p } = await supabase
      .from("investor_profiles")
      .select("kyc_status")
      .eq("user_id", user.id)
      .maybeSingle();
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
    setLoading(true);
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      setError("Connexion requise");
      setLoading(false);
      return;
    }

    let finalUrl = url.trim();
    let storagePath: string | null = null;

    if (file) {
      const ext = file.name.split(".").pop() || "jpg";
      const path = `${user.id}/${docType}_${Date.now()}.${ext}`;
      const { error: upErr } = await supabase.storage.from("kyc-docs").upload(path, file, {
        upsert: true,
        contentType: file.type || "image/jpeg",
      });
      if (upErr) {
        // fallback: try public-ish or message
        setError("Upload Storage: " + upErr.message + " — vous pouvez coller une URL en secours.");
        setLoading(false);
        return;
      }
      storagePath = path;
      const { data: signed } = await supabase.storage.from("kyc-docs").createSignedUrl(path, 60 * 60 * 24 * 7);
      finalUrl = signed?.signedUrl || path;
    }

    if (!finalUrl) {
      setError("Fichier ou URL requis");
      setLoading(false);
      return;
    }

    await supabase.from("investor_profiles").upsert(
      { user_id: user.id, kyc_status: "PENDING", updated_at: new Date().toISOString() },
      { onConflict: "user_id" }
    );
    await supabase.from("profiles").update({ is_investisseur: true }).eq("id", user.id);

    const { error: err } = await supabase.from("kyc_documents").insert({
      user_id: user.id,
      doc_type: docType,
      url: finalUrl,
      storage_path: storagePath,
      status: "PENDING",
    });
    setLoading(false);
    if (err) {
      setError(err.message);
      return;
    }
    setOk("Document soumis — validation manuelle KTP.");
    setUrl("");
    setFile(null);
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
          CNI + selfie. Upload fichier ou URL. Validation manuelle. Données pour vérification
          d&apos;identité uniquement.
        </p>
      </div>
      <form onSubmit={submit} className="bg-white border rounded-2xl p-5 space-y-3">
        <select
          value={docType}
          onChange={(e) => setDocType(e.target.value)}
          className="w-full border rounded-xl px-3 py-2"
        >
          <option value="CNI">CNI / pièce d&apos;identité</option>
          <option value="SELFIE">Selfie</option>
          <option value="OTHER">Autre</option>
        </select>
        <input
          type="file"
          accept="image/*,.pdf"
          onChange={(e) => setFile(e.target.files?.[0] || null)}
          className="w-full text-sm"
        />
        <input
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          placeholder="Ou URL du fichier (secours)"
          className="w-full border rounded-xl px-3 py-2"
        />
        <button
          type="submit"
          disabled={loading}
          className="w-full py-2.5 rounded-xl bg-blue-600 text-white text-sm font-medium disabled:opacity-50"
        >
          {loading ? "Envoi…" : "Soumettre"}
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
