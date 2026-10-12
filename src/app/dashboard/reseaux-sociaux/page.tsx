"use client";

import { FormEvent, useEffect, useState } from "react";
import { Share2 } from "lucide-react";

type Links = { facebook: string; instagram: string; whatsapp: string; tiktok: string };

export default function ReseauxPage() {
  const [links, setLinks] = useState<Links>({ facebook: "", instagram: "", whatsapp: "https://wa.me/2250502012011", tiktok: "" });
  const [msg, setMsg] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch("/api/settings/social")
      .then((r) => r.json())
      .then((j) => {
        if (j.links) setLinks((prev) => ({ ...prev, ...j.links }));
      })
      .catch(() => {});
  }, []);

  async function save(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setMsg("");
    const res = await fetch("/api/settings/social", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(links),
    });
    setLoading(false);
    setMsg(res.ok ? "Enregistré" : "Erreur d'enregistrement");
  }

  return (
    <div className="max-w-xl">
      <h1 className="text-2xl font-bold mb-1 flex items-center gap-2">
        <Share2 className="w-6 h-6 text-blue-600" /> Réseaux sociaux
      </h1>
      <p className="text-slate-500 text-sm mb-6">Liens publics de KTP Immobilier</p>
      <form onSubmit={save} className="rounded-2xl border bg-white p-5 space-y-3">
        {msg ? <p className="text-sm text-emerald-600">{msg}</p> : null}
        {(["facebook", "instagram", "whatsapp", "tiktok"] as const).map((k) => (
          <label key={k} className="block text-sm">
            <span className="capitalize text-slate-500">{k}</span>
            <input
              className="mt-1 w-full border rounded-xl px-3 py-2"
              value={links[k]}
              onChange={(e) => setLinks({ ...links, [k]: e.target.value })}
              placeholder={`URL ${k}`}
            />
          </label>
        ))}
        <button disabled={loading} className="rounded-xl bg-blue-600 text-white px-4 py-2 text-sm font-medium">
          Enregistrer
        </button>
      </form>
    </div>
  );
}
