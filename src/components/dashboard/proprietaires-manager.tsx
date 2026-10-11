"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";

type Prop = {
  id: string;
  nom?: string;
  prenoms?: string;
  telephone?: string;
  whatsapp?: string;
  adresse?: string;
  niveau_fiabilite?: string;
};

export function ProprietairesManager({ initial }: { initial: Prop[] }) {
  const router = useRouter();
  const [rows, setRows] = useState(initial);
  const [editId, setEditId] = useState<string | null>(null);
  const [showNew, setShowNew] = useState(false);
  const [form, setForm] = useState({
    nom: "",
    prenoms: "",
    telephone: "",
    whatsapp: "",
    adresse: "",
    niveau_fiabilite: "MOYEN",
  });
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(false);

  function startEdit(p: Prop) {
    setEditId(p.id);
    setShowNew(false);
    setForm({
      nom: p.nom || "",
      prenoms: p.prenoms || "",
      telephone: p.telephone || "",
      whatsapp: p.whatsapp || "",
      adresse: p.adresse || "",
      niveau_fiabilite: p.niveau_fiabilite || "MOYEN",
    });
    setErr("");
  }

  function startNew() {
    setEditId(null);
    setShowNew(true);
    setForm({
      nom: "",
      prenoms: "",
      telephone: "",
      whatsapp: "",
      adresse: "",
      niveau_fiabilite: "MOYEN",
    });
    setErr("");
  }

  async function save(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setErr("");
    if (showNew) {
      const res = await fetch("/api/proprietaires", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const json = await res.json();
      setLoading(false);
      if (!res.ok) {
        setErr(json.error || "Création impossible");
        return;
      }
      setShowNew(false);
      router.refresh();
      return;
    }
    if (!editId) return;
    const res = await fetch(`/api/proprietaires/${editId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    const json = await res.json();
    setLoading(false);
    if (!res.ok) {
      setErr(json.error || "Modification impossible");
      return;
    }
    setEditId(null);
    setRows((prev) =>
      prev.map((r) => (r.id === editId ? { ...r, ...form, id: editId } : r))
    );
    router.refresh();
  }

  async function remove(id: string) {
    if (!confirm("Supprimer ce propriétaire ?")) return;
    const res = await fetch(`/api/proprietaires/${id}`, { method: "DELETE" });
    if (!res.ok) {
      setErr("Suppression impossible");
      return;
    }
    setRows((prev) => prev.filter((r) => r.id !== id));
    if (editId === id) setEditId(null);
    router.refresh();
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center gap-3 flex-wrap">
        <p className="text-slate-500 text-sm">{rows.length} propriétaire(s)</p>
        <button type="button" onClick={startNew} className="rounded-xl bg-blue-600 text-white px-4 py-2 text-sm font-medium">
          + Ajouter
        </button>
      </div>

      {(showNew || editId) && (
        <form onSubmit={save} className="rounded-2xl border bg-white p-4 space-y-3">
          <h2 className="font-semibold">{showNew ? "Nouveau propriétaire" : "Modifier"}</h2>
          {err ? <p className="text-sm text-red-600">{err}</p> : null}
          <div className="grid sm:grid-cols-2 gap-3">
            <input className="border rounded-xl px-3 py-2" placeholder="Nom *" required value={form.nom} onChange={(e) => setForm({ ...form, nom: e.target.value })} />
            <input className="border rounded-xl px-3 py-2" placeholder="Prénoms" value={form.prenoms} onChange={(e) => setForm({ ...form, prenoms: e.target.value })} />
            <input className="border rounded-xl px-3 py-2" placeholder="Téléphone *" required value={form.telephone} onChange={(e) => setForm({ ...form, telephone: e.target.value })} />
            <input className="border rounded-xl px-3 py-2" placeholder="WhatsApp" value={form.whatsapp} onChange={(e) => setForm({ ...form, whatsapp: e.target.value })} />
            <input className="border rounded-xl px-3 py-2 sm:col-span-2" placeholder="Adresse" value={form.adresse} onChange={(e) => setForm({ ...form, adresse: e.target.value })} />
            <select className="border rounded-xl px-3 py-2" value={form.niveau_fiabilite} onChange={(e) => setForm({ ...form, niveau_fiabilite: e.target.value })}>
              <option value="FAIBLE">Fiabilité faible</option>
              <option value="MOYEN">Fiabilité moyenne</option>
              <option value="ELEVE">Fiabilité élevée</option>
              <option value="EXCELLENT">Fiabilité excellente</option>
            </select>
          </div>
          <div className="flex gap-2">
            <button type="submit" disabled={loading} className="rounded-xl bg-blue-600 text-white px-4 py-2 text-sm font-medium">
              {loading ? "…" : "Enregistrer"}
            </button>
            <button type="button" className="rounded-xl border px-4 py-2 text-sm" onClick={() => { setShowNew(false); setEditId(null); }}>
              Annuler
            </button>
          </div>
        </form>
      )}

      <div className="rounded-2xl border bg-white overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-left text-slate-500">
            <tr>
              <th className="p-3">Nom</th>
              <th className="p-3">Téléphone</th>
              <th className="p-3">WhatsApp</th>
              <th className="p-3">Actions</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((p) => (
              <tr key={p.id} className="border-t">
                <td className="p-3 font-medium">{p.nom} {p.prenoms}</td>
                <td className="p-3">{p.telephone || "—"}</td>
                <td className="p-3">{p.whatsapp || "—"}</td>
                <td className="p-3">
                  <div className="flex gap-2">
                    <button type="button" className="text-blue-600 text-xs font-medium" onClick={() => startEdit(p)}>Modifier</button>
                    <button type="button" className="text-red-600 text-xs font-medium" onClick={() => remove(p.id)}>Suppr.</button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
