"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Loader2, ArrowLeft, Megaphone, Check, Image as ImageIcon, FileText } from "lucide-react";

const STEPS = [
  { id: 1, label: "Infos", icon: FileText },
  { id: 2, label: "Médias", icon: ImageIcon },
  { id: 3, label: "Publier", icon: Megaphone },
];

export default function NouveauBienPage() {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [createdId, setCreatedId] = useState<string | null>(null);
  const [form, setForm] = useState({
    titre: "",
    description: "",
    prix: "",
    type: "MAISON",
    transaction: "LOCATION",
    adresse: "",
    ville: "",
    quartier: "",
    status: "BROUILLON",
  });

  function set<K extends keyof typeof form>(k: K, v: string) {
    setForm((f) => ({ ...f, [k]: v }));
  }

  const input =
    "w-full border border-slate-200 rounded-xl px-3 py-2.5 text-sm focus:ring-2 focus:ring-orange-500/30 outline-none bg-white";

  async function saveInfos(e: FormEvent) {
    e.preventDefault();
    if (!form.titre.trim()) {
      setError("Le titre de l'annonce est obligatoire");
      return;
    }
    if (!form.prix.trim()) {
      setError("Indiquez un prix");
      return;
    }
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/biens", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          titre: form.titre.trim(),
          description: form.description.trim(),
          prix: Number(form.prix) || 0,
          type: form.type,
          transaction: form.transaction,
          adresse: form.adresse.trim(),
          ville: form.ville.trim(),
          quartier: form.quartier.trim(),
          status: "BROUILLON",
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Création impossible");
        setLoading(false);
        return;
      }
      const id = String(json.bien?.id || json.id || "");
      if (!id) {
        setError("Annonce créée sans identifiant");
        setLoading(false);
        return;
      }
      setCreatedId(id);
      setStep(2);
    } catch {
      setError("Erreur réseau");
    }
    setLoading(false);
  }

  function goMedias() {
    if (createdId) router.push(`/dashboard/biens/${createdId}`);
  }

  async function publishNow() {
    if (!createdId) return;
    setLoading(true);
    setError("");
    try {
      const res = await fetch(`/api/biens/${createdId}`, {
        method: "PATCH",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "PUBLIE" }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        // fallback POST style
        const res2 = await fetch("/api/biens", {
          method: "PUT",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id: createdId, status: "PUBLIE" }),
        });
        if (!res2.ok) {
          setError(json.error || "Publication impossible — ouvrez la fiche pour publier après les médias");
          setLoading(false);
          return;
        }
      }
      setStep(3);
    } catch {
      setError("Erreur réseau");
    }
    setLoading(false);
  }

  return (
    <div className="max-w-xl mx-auto">
      <Link
        href="/dashboard"
        className="inline-flex items-center gap-1 text-sm text-slate-500 hover:text-slate-800 mb-4"
      >
        <ArrowLeft className="w-4 h-4" /> Mon espace
      </Link>

      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
          <Megaphone className="w-7 h-7 text-orange-500" />
          Faire une annonce
        </h1>
        <p className="text-sm text-slate-500 mt-1">
          Parcours guidé : informations → photos & vidéo → mise en ligne.
        </p>
      </div>

      {/* Steps */}
      <div className="flex gap-2 mb-8">
        {STEPS.map((s) => {
          const Icon = s.icon;
          const active = step === s.id;
          const done = step > s.id;
          return (
            <div
              key={s.id}
              className={`flex-1 rounded-xl border px-2 py-2 text-center text-xs font-medium ${
                active
                  ? "border-orange-400 bg-orange-50 text-orange-900"
                  : done
                    ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                    : "border-slate-200 text-slate-400"
              }`}
            >
              <Icon className="w-4 h-4 mx-auto mb-1" />
              {s.label}
              {done ? <Check className="w-3 h-3 inline ml-1" /> : null}
            </div>
          );
        })}
      </div>

      {error ? (
        <div className="mb-4 rounded-xl border border-red-200 bg-red-50 text-red-800 text-sm px-3 py-2">
          {error}
        </div>
      ) : null}

      {step === 1 && (
        <form onSubmit={saveInfos} className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div>
            <label className="text-xs font-medium text-slate-600">Titre de l&apos;annonce *</label>
            <input
              className={input}
              required
              placeholder="Ex. Chambre-salon Cocody Angré"
              value={form.titre}
              onChange={(e) => set("titre", e.target.value)}
            />
          </div>
          <div>
            <label className="text-xs font-medium text-slate-600">Description</label>
            <textarea
              className={input + " min-h-[100px]"}
              placeholder="Points forts, état, accès…"
              value={form.description}
              onChange={(e) => set("description", e.target.value)}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-medium text-slate-600">Prix (FCFA) *</label>
              <input
                className={input}
                required
                inputMode="numeric"
                placeholder="150000"
                value={form.prix}
                onChange={(e) => set("prix", e.target.value)}
              />
            </div>
            <div>
              <label className="text-xs font-medium text-slate-600">Transaction</label>
              <select className={input} value={form.transaction} onChange={(e) => set("transaction", e.target.value)}>
                <option value="LOCATION">Location</option>
                <option value="VENTE">Vente</option>
              </select>
            </div>
          </div>
          <div>
            <label className="text-xs font-medium text-slate-600">Type de bien</label>
            <select className={input} value={form.type} onChange={(e) => set("type", e.target.value)}>
              <option value="MAISON">Maison</option>
              <option value="APPARTEMENT">Appartement</option>
              <option value="STUDIO">Studio</option>
              <option value="TERRAIN">Terrain</option>
              <option value="COMMERCE">Commerce</option>
              <option value="AUTRE">Autre</option>
            </select>
          </div>
          <div>
            <label className="text-xs font-medium text-slate-600">Adresse / repère</label>
            <input className={input} placeholder="Rue, proche de…" value={form.adresse} onChange={(e) => set("adresse", e.target.value)} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-medium text-slate-600">Ville</label>
              <input className={input} placeholder="Abidjan" value={form.ville} onChange={(e) => set("ville", e.target.value)} />
            </div>
            <div>
              <label className="text-xs font-medium text-slate-600">Quartier</label>
              <input className={input} placeholder="Cocody…" value={form.quartier} onChange={(e) => set("quartier", e.target.value)} />
            </div>
          </div>
          <button
            disabled={loading}
            className="w-full rounded-xl bg-orange-500 hover:bg-orange-400 text-white px-4 py-3.5 font-bold flex items-center justify-center gap-2 disabled:opacity-60"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" /> Enregistrement…
              </>
            ) : (
              "Continuer → Photos & vidéo"
            )}
          </button>
        </form>
      )}

      {step === 2 && createdId && (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
          <p className="text-sm text-slate-700">
            Annonce enregistrée en <strong>brouillon</strong>. Ajoutez maintenant{" "}
            <strong>au moins 6 photos</strong> et <strong>1 vidéo</strong> pour pouvoir la publier
            proprement.
          </p>
          <button
            type="button"
            onClick={goMedias}
            className="w-full rounded-xl bg-blue-600 text-white font-semibold py-3.5"
          >
            Ouvrir la fiche — ajouter photos & vidéo
          </button>
          <button
            type="button"
            onClick={() => setStep(3)}
            className="w-full rounded-xl border border-slate-200 text-slate-700 font-medium py-3"
          >
            Médias plus tard — voir l&apos;étape Publier
          </button>
        </div>
      )}

      {step === 3 && createdId && (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/50 p-6 space-y-4 text-center">
          <Check className="w-12 h-12 text-emerald-600 mx-auto" />
          <h2 className="text-lg font-bold text-slate-900">Presque terminé</h2>
          <p className="text-sm text-slate-600">
            Vérifiez les médias sur la fiche, puis publiez pour apparaître dans le catalogue public.
          </p>
          <div className="flex flex-col gap-2">
            <Link
              href={`/dashboard/biens/${createdId}`}
              className="rounded-xl bg-orange-500 text-white font-bold py-3.5"
            >
              Gérer l&apos;annonce (médias + publier)
            </Link>
            <Link href="/dashboard/biens" className="rounded-xl border bg-white py-3 text-sm font-medium text-slate-700">
              Voir toutes mes annonces
            </Link>
            <Link href="/dashboard" className="text-sm text-blue-600 font-medium">
              Retour mon espace
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
