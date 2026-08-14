"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";

type Row = {
  id: string;
  user_id: string;
  doc_type: string;
  url: string | null;
  status: string;
  created_at: string;
};

export default function AdminKycPage() {
  const [rows, setRows] = useState<Row[]>([]);
  const [error, setError] = useState("");

  async function load() {
    const supabase = createClient();
    const { data, error: e } = await supabase
      .from("kyc_documents")
      .select("id, user_id, doc_type, url, status, created_at")
      .order("created_at", { ascending: false })
      .limit(100);
    if (e) setError(e.message);
    setRows((data as Row[]) || []);
  }

  useEffect(() => {
    load();
  }, []);

  async function setStatus(id: string, userId: string, status: "VERIFIED" | "REJECTED") {
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();
    await supabase
      .from("kyc_documents")
      .update({ status, reviewed_by: user?.id, reviewed_at: new Date().toISOString() })
      .eq("id", id);
    if (status === "VERIFIED") {
      await supabase
        .from("investor_profiles")
        .update({ kyc_status: "VERIFIED", updated_at: new Date().toISOString() })
        .eq("user_id", userId);
    } else {
      await supabase
        .from("investor_profiles")
        .update({ kyc_status: "REJECTED", updated_at: new Date().toISOString() })
        .eq("user_id", userId);
    }
    await supabase.from("audit_logs").insert({
      actor_id: user?.id,
      action: "KYC_" + status,
      entity_type: "kyc_documents",
      entity_id: id,
      new_value: { status, user_id: userId },
    });
    await load();
  }

  return (
    <div className="max-w-3xl space-y-4">
      <Link href="/dashboard/invest" className="text-sm text-blue-600 hover:underline">
        ← KTP Invest
      </Link>
      <h1 className="text-xl font-bold">Validation KYC</h1>
      {error && <p className="text-sm text-red-600">{error}</p>}
      <div className="bg-white border rounded-2xl divide-y">
        {rows.length === 0 && <p className="p-4 text-sm text-slate-500">Aucun document.</p>}
        {rows.map((r) => (
          <div key={r.id} className="p-4 flex flex-wrap items-center justify-between gap-2">
            <div className="text-sm">
              <p className="font-medium">
                {r.doc_type} — {r.status}
              </p>
              <p className="text-xs text-slate-500">{r.user_id.slice(0, 8)}…</p>
              {r.url && (
                <a href={r.url} target="_blank" rel="noreferrer" className="text-xs text-blue-600">
                  Ouvrir
                </a>
              )}
            </div>
            {r.status === "PENDING" && (
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setStatus(r.id, r.user_id, "VERIFIED")}
                  className="text-xs px-3 py-1.5 rounded-lg bg-emerald-600 text-white"
                >
                  Valider
                </button>
                <button
                  type="button"
                  onClick={() => setStatus(r.id, r.user_id, "REJECTED")}
                  className="text-xs px-3 py-1.5 rounded-lg bg-red-600 text-white"
                >
                  Rejeter
                </button>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
