"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";

export default function NouveauBienPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState({
    titre: "",
    description: "",
    prix: "",
    type: "MAISON",
    transaction: "LOCATION",
    adresse: "",
    status: "BROUILLON",
  });

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    const res = await fetch("/api/biens", {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...form,
        prix: Number(form.prix) || 0,
      }),
    });
    const json = await res.json();
    setLoading(false);
    if (!res.ok) {
      setError(json.error || "Création impossible");
      return;
    }
    router.push(json.id ? `/dashboard/biens/${json.id}` : "/dashboard/biens");
    router.refresh();
  }

  return (
    <div className="max-w-xl">
      <h1 className="text-2xl font-bold mb-4">Nouveau bien</h1>
      {error ? <p className="text-red-600 text-sm mb-3">{error}</p> : null}
      <form onSubmit={onSubmit} className="space-y-3">
        {(["titre", "adresse", "prix"] as const).map((k) => (
          <input
            key={k}
            required={k !== "prix"}
            className="w-full border rounded-xl px-3 py-2"
            placeholder={k}
            value={form[k]}
            onChange={(e) => setForm({ ...form, [k]: e.target.value })}
          />
        ))}
        <textarea
          className="w-full border rounded-xl px-3 py-2 min-h-[100px]"
          placeholder="Description"
          value={form.description}
          onChange={(e) => setForm({ ...form, description: e.target.value })}
        />
        <select className="w-full border rounded-xl px-3 py-2" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
          <option value="MAISON">Maison</option>
          <option value="TERRAIN">Terrain</option>
        </select>
        <select className="w-full border rounded-xl px-3 py-2" value={form.transaction} onChange={(e) => setForm({ ...form, transaction: e.target.value })}>
          <option value="LOCATION">Location</option>
          <option value="VENTE">Vente</option>
        </select>
        <select className="w-full border rounded-xl px-3 py-2" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
          <option value="BROUILLON">Brouillon</option>
          <option value="EN_ATTENTE">En attente</option>
          <option value="PUBLIE">Publié</option>
        </select>
        <button disabled={loading} className="rounded-xl bg-blue-600 text-white px-4 py-2 font-medium">
          {loading ? "Enregistrement…" : "Enregistrer"}
        </button>
      </form>
    </div>
  );
}
