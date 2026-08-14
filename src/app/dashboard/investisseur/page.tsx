"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";

type Profile = {
  full_name: string | null;
  phone: string | null;
  kyc_status: string;
};
type Interest = {
  id: string;
  montant_souhaite: number | null;
  status: string;
  created_at: string;
  projet_id: string;
};
type Contrib = {
  id: string;
  montant: number;
  status: string;
  projet_id: string;
  created_at: string;
};


function PaymentsList() {
  const [rows, setRows] = useState<{ id: string; amount: number; status: string; transaction_id: string | null }[]>([]);
  useEffect(() => {
    (async () => {
      const supabase = createClient();
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      const { data } = await supabase
        .from("payment_transactions")
        .select("id, amount, status, transaction_id")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false });
      setRows((data as { id: string; amount: number; status: string; transaction_id: string | null }[]) || []);
    })();
  }, []);
  return (
    <section className="bg-white border rounded-2xl p-5">
      <h2 className="font-semibold mb-2">Mes paiements</h2>
      {rows.length === 0 && <p className="text-sm text-slate-500">Aucun paiement.</p>}
      <ul className="space-y-2">
        {rows.map((r) => (
          <li key={r.id} className="text-sm">
            {Number(r.amount).toLocaleString("fr-FR")} XOF — {r.status}
            {r.transaction_id ? ` · ${r.transaction_id}` : ""}
          </li>
        ))}
      </ul>
    </section>
  );
}

export default function InvestisseurDashboard() {
  const [prof, setProf] = useState<Profile | null>(null);
  const [interets, setInterets] = useState<Interest[]>([]);
  const [contribs, setContribs] = useState<Contrib[]>([]);
  const [mode, setMode] = useState("PRE_LAUNCH");
  const [msg, setMsg] = useState("");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [loading, setLoading] = useState(true);

  async function load() {
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    const { data: s } = await supabase.from("system_settings").select("value").eq("key", "REGULATORY_MODE").maybeSingle();
    if (s?.value) setMode(s.value);

    let { data: p } = await supabase.from("investor_profiles").select("*").eq("user_id", user.id).maybeSingle();
    if (!p) {
      await supabase.from("investor_profiles").insert({ user_id: user.id, full_name: user.user_metadata?.full_name || null });
      const r = await supabase.from("investor_profiles").select("*").eq("user_id", user.id).maybeSingle();
      p = r.data;
    }
    if (p) {
      setProf(p as Profile);
      setName(p.full_name || "");
      setPhone(p.phone || "");
    }

    const { data: ints } = await supabase
      .from("interets_invest")
      .select("id, montant_souhaite, status, created_at, projet_id")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false });
    setInterets((ints as Interest[]) || []);

    const { data: c } = await supabase
      .from("contributions")
      .select("id, montant, status, projet_id, created_at")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false });
    setContribs((c as Contrib[]) || []);
    setLoading(false);
  }

  useEffect(() => {
    load();
  }, []);

  async function saveProfile(e: React.FormEvent) {
    e.preventDefault();
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    await supabase
      .from("investor_profiles")
      .update({
        full_name: name.trim(),
        phone: phone.trim(),
        accepted_risks_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .eq("user_id", user.id);
    setMsg("Profil enregistré");
    await load();
  }

  if (loading) return <p className="text-sm text-slate-500">Chargement…</p>;

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Espace investisseur</h1>
        <p className="text-sm text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2 mt-2">
          Mode <strong>{mode}</strong>. Si AUTHORIZED, les paiements CinetPay sont disponibles sur les fiches projet. Capital non garanti.
        </p>
      </div>

      <section className="bg-white border rounded-2xl p-5 space-y-3">
        <h2 className="font-semibold">Mon profil</h2>
        <p className="text-xs text-slate-500">
          KYC : <span className="font-medium">{prof?.kyc_status || "NOT_STARTED"}</span>
        </p>
        <form onSubmit={saveProfile} className="space-y-2">
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Nom complet"
            className="w-full px-3 py-2.5 rounded-xl border outline-none"
          />
          <input
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="WhatsApp +225…"
            className="w-full px-3 py-2.5 rounded-xl border outline-none"
          />
          <button type="submit" className="px-4 py-2 rounded-xl bg-blue-600 text-white text-sm">
            Enregistrer
          </button>
        </form>
        {msg && <p className="text-xs text-emerald-600">{msg}</p>}
        <Link href="/dashboard/kyc" className="text-sm text-blue-600 hover:underline inline-block">
          Déposer mon KYC (CNI / selfie) →
        </Link>
      </section>

      <section className="bg-white border rounded-2xl p-5">
        <h2 className="font-semibold mb-3">Mes intérêts</h2>
        {interets.length === 0 && <p className="text-sm text-slate-500">Aucun intérêt pour l&apos;instant.</p>}
        <ul className="space-y-2">
          {interets.map((i) => (
            <li key={i.id} className="text-sm border-b pb-2">
              Projet {i.projet_id.slice(0, 8)}… —{" "}
              {i.montant_souhaite ? Number(i.montant_souhaite).toLocaleString("fr-FR") + " FCFA" : "n/c"} —{" "}
              {i.status}
              <Link href={`/invest/${i.projet_id}`} className="text-blue-600 text-xs ml-2">
                Voir
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="bg-white border rounded-2xl p-5">
        <h2 className="font-semibold mb-2">Intentions enregistrées</h2>
        <p className="text-xs text-slate-500 mb-3">Statuts manuels uniquement — pas de paiement en ligne.</p>
        {contribs.length === 0 && <p className="text-sm text-slate-500">Aucune.</p>}
        <ul className="space-y-2">
          {contribs.map((c) => (
            <li key={c.id} className="text-sm">
              {Number(c.montant).toLocaleString("fr-FR")} FCFA — {c.status}
            </li>
          ))}
        </ul>
      </section>

      <PaymentsList />
      <Link href="/invest" className="text-sm text-orange-600 hover:underline">
        Voir les projets KTP Invest →
      </Link>
    </div>
  );
}
