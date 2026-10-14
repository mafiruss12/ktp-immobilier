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

const empty = {
  nom: "",
  prenoms: "",
  telephone: "",
  whatsapp: "",
  adresse: "",
  niveau_fiabilite: "MOYEN",
};

export function ProprietairesManager({ initial }: { initial: Prop[] }) {
  const router = useRouter();
  const [rows, setRows] = useState(initial);
  const [editId, setEditId] = useState<string | null>(null);
  const [showNew, setShowNew] = useState(false);
  const [form, setForm] = useState(empty);
  const [err, setErr] = useState("");
  const [ok, setOk] = useState("");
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
    setOk("");
  }

  function startNew() {
    setEditId(null);
    setShowNew(true);
    setForm(empty);
    setErr("");
    setOk("");
  }

  function cancel() {
    setEditId(null);
    setShowNew(false);
    setForm(empty);
  }

  async function save(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setErr("");
    setOk("");
    try {
      if (showNew) {
        const res = await fetch("/api/proprietaires", {
          method: "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(form),
        });
        const json = await res.json();
        if (!res.ok) {
          setErr(json.error || "Création impossible");
          setLoading(false);
          return;
        }
        if (json.proprietaire || json.id) {
          const row = json.proprietaire || { id: json.id, ...form };
          setRows((prev) => [{ ...row, id: String(row.id) }, ...prev]);
        }
        setShowNew(false);
        setOk("Propriétaire ajouté");
        router.refresh();
        setLoading(false);
        return;
      }
      if (!editId) return;
      const res = await fetch(`/api/proprietaires/${editId}`, {
        method: "PATCH",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const json = await res.json();
      if (!res.ok) {
        setErr(json.error || "Modification impossible");
        setLoading(false);
        return;
      }
      setRows((prev) => prev.map((r) => (r.id === editId ? { ...r, ...form, id: editId } : r)));
      setEditId(null);
      setOk("Modifications enregistrées");
      router.refresh();
    } catch {
      setErr("Erreur réseau");
    }
    setLoading(false);
  }

  async function remove(id: string, label: string) {
    if (!confirm(`Supprimer « ${label} » ?`)) return;
    setErr("");
    try {
      const res = await fetch(`/api/proprietaires/${id}`, {
        method: "DELETE",
        credentials: "include",
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErr(json.error || "Suppression impossible");
        return;
      }
      setRows((prev) => prev.filter((r) => r.id !== id));
      if (editId === id) cancel();
      router.refresh();
    } catch {
      setErr("Erreur réseau");
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center gap-3 flex-wrap">
        <p className="text-slate-500 text-sm">{rows.length} propriétaire(s)</p>
        <button
          type="button"
          onClick={startNew}
          className="rounded-xl bg-blue-600 text-white px-4 py-2.5 text-sm font-semibold shadow-md"
        >
          + Ajouter
        </button>
      </div>

      {err ? <p className="text-sm text-red-600 bg-red-50 border border-red-100 rounded-xl p-3">{err}</p> : null}
      {ok ? <p className="text-sm text-emerald-700 bg-emerald-50 border border-emerald-100 rounded-xl p-3">{ok}</p> : null}

      {(showNew || editId) && (
        <form onSubmit={save} className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3 shadow-sm">
          <h2 className="font-semibold text-slate-900">{showNew ? "Nouveau propriétaire" : "Modifier"}</h2>
          <div className="grid sm:grid-cols-2 gap-3">
            <input required className="border rounded-xl px-3 py-2" placeholder="Nom *" value={form.nom} onChange={(e) => setForm({ ...form, nom: e.target.value })} />
            <input className="border rounded-xl px-3 py-2" placeholder="Prénoms" value={form.prenoms} onChange={(e) => setForm({ ...form, prenoms: e.target.value })} />
            <input required className="border rounded-xl px-3 py-2" placeholder="Téléphone *" value={form.telephone} onChange={(e) => setForm({ ...form, telephone: e.target.value })} />
            <input className="border rounded-xl px-3 py-2" placeholder="WhatsApp" value={form.whatsapp} onChange={(e) => setForm({ ...form, whatsapp: e.target.value })} />
            <input className="border rounded-xl px-3 py-2 sm:col-span-2" placeholder="Adresse" value={form.adresse} onChange={(e) => setForm({ ...form, adresse: e.target.value })} />
            <select className="border rounded-xl px-3 py-2" value={form.niveau_fiabilite} onChange={(e) => setForm({ ...form, niveau_fiabilite: e.target.value })}>
              <option value="FAIBLE">Fiabilité faible</option>
              <option value="MOYEN">Fiabilité moyenne</option>
              <option value="ELEVE">Fiabilité élevée</option>
            </select>
          </div>
          <div className="flex gap-2">
            <button type="submit" disabled={loading} className="rounded-xl bg-slate-900 text-white px-4 py-2 text-sm font-medium disabled:opacity-50">
              {loading ? "Enregistrement…" : "Enregistrer"}
            </button>
            <button type="button" onClick={cancel} className="rounded-xl border px-4 py-2 text-sm">
              Annuler
            </button>
          </div>
        </form>
      )}

      <div className="grid gap-3 sm:grid-cols-2">
        {rows.map((p) => {
          const label = [p.nom, p.prenoms].filter(Boolean).join(" ") || "Sans nom";
          return (
            <div key={p.id} className="rounded-2xl border border-slate-200 bg-white p-4 flex flex-col gap-2">
              <div className="font-semibold text-slate-900">{label}</div>
              <p className="text-sm text-slate-600">{p.telephone || "—"}</p>
              <p className="text-xs text-slate-400 line-clamp-1">{p.adresse || ""}</p>
              <div className="mt-2 flex gap-2">
                <button type="button" onClick={() => startEdit(p)} className="flex-1 py-2 rounded-xl bg-blue-600 text-white text-sm font-medium">
                  Modifier
                </button>
                <button type="button" onClick={() => remove(p.id, label)} className="px-3 py-2 rounded-xl border border-red-200 text-red-600 text-sm font-medium">
                  Suppr.
                </button>
              </div>
            </div>
          );
        })}
      </div>
      {rows.length === 0 && !showNew ? (
        <p className="text-center text-slate-500 text-sm py-8">Aucun propriétaire. Cliquez sur + Ajouter.</p>
      ) : null}
    </div>
  );
}
