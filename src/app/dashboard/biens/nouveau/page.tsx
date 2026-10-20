"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Loader2,
  ArrowLeft,
  Megaphone,
  Check,
  Image as ImageIcon,
  FileText,
  MapPin,
  Home,
} from "lucide-react";

const STEPS = [
  { id: 1, label: "Infos", icon: FileText },
  { id: 2, label: "Médias", icon: ImageIcon },
  { id: 3, label: "Publier", icon: Megaphone },
];

export default function CreerAnnoncePage() {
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
    ville: "Abidjan",
    quartier: "",
    village: "",
    pieces: "",
    surface: "",
  });

  function setField<K extends keyof typeof form>(k: K, v: string) {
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
    if (!form.prix.trim() || Number(form.prix) <= 0) {
      setError("Indiquez un prix valide");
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
          village: form.village.trim() || null,
          pieces: form.pieces ? Number(form.pieces) : null,
          surface: form.surface ? Number(form.surface) : null,
          status: "BROUILLON",
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(
          json.error ||
            (res.status === 401
              ? "Connectez-vous pour créer une annonce"
              : res.status === 403
                ? "Seuls les propriétaires, agents et admins peuvent publier. Passez en compte propriétaire dans le profil."
                : "Création impossible")
        );
        setLoading(false);
        return;
      }
      const id = String(json.bien?.id || json.id || "");
      if (!id) {
        setError("Annonce enregistrée mais identifiant manquant — ouvrez Mes annonces");
        setLoading(false);
        return;
      }
      setCreatedId(id);
      setStep(2);
    } catch {
      setError("Erreur réseau. Réessayez.");
    }
    setLoading(false);
  }

  function goMedias() {
    if (createdId) router.push(`/dashboard/biens/${createdId}`);
  }

  return (
    <div className="max-w-xl mx-auto pb-12">
      <Link
        href="/dashboard"
        className="inline-flex items-center gap-1 text-sm text-slate-500 hover:text-slate-800 mb-4"
      >
        <ArrowLeft className="w-4 h-4" /> Mon espace
      </Link>

      <div className="mb-6 rounded-2xl bg-gradient-to-br from-orange-500 to-amber-500 text-white p-5 shadow-lg shadow-orange-500/25">
        <div className="flex items-start gap-3">
          <div className="rounded-xl bg-white/20 p-2.5">
            <Megaphone className="w-7 h-7" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Créer une annonce</h1>
            <p className="text-sm text-orange-50 mt-1">
              Publiez votre maison, appartement ou terrain en Côte d&apos;Ivoire — visible sur le
              catalogue public KTP Immobilier.
            </p>
          </div>
        </div>
      </div>

      <div className="flex gap-2 mb-8">
        {STEPS.map((s) => {
          const Icon = s.icon;
          const active = step === s.id;
          const done = step > s.id;
          return (
            <div
              key={s.id}
              className={`flex-1 rounded-xl border px-2 py-2.5 text-center text-xs font-semibold ${
                active
                  ? "border-orange-400 bg-orange-50 text-orange-900"
                  : done
                    ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                    : "border-slate-200 text-slate-400 bg-white"
              }`}
            >
              <Icon className="w-4 h-4 mx-auto mb-1" />
              {s.label}
              {done ? <Check className="w-3 h-3 inline ml-0.5" /> : null}
            </div>
          );
        })}
      </div>

      {error ? (
        <div className="mb-4 rounded-xl border border-red-200 bg-red-50 text-red-800 text-sm px-3 py-2.5">
          {error}
          {error.includes("propriétaire") ? (
            <p className="mt-2">
              <Link href="/dashboard/parametres" className="underline font-medium">
                Ouvrir le profil
              </Link>
            </p>
          ) : null}
        </div>
      ) : null}

      {step === 1 && (
        <form
          onSubmit={saveInfos}
          className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
        >
          <div className="flex items-center gap-2 text-slate-800 font-semibold text-sm mb-1">
            <Home className="w-4 h-4 text-orange-500" /> Informations du bien
          </div>

          <div>
            <label className="text-xs font-medium text-slate-600">Titre de l&apos;annonce *</label>
            <input
              className={input}
              required
              placeholder="Ex. Chambre-salon Cocody Angré"
              value={form.titre}
              onChange={(e) => setField("titre", e.target.value)}
            />
          </div>

          <div>
            <label className="text-xs font-medium text-slate-600">Description</label>
            <textarea
              className={input + " min-h-[100px]"}
              placeholder="État, accès, équipements, points forts…"
              value={form.description}
              onChange={(e) => setField("description", e.target.value)}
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
                onChange={(e) => setField("prix", e.target.value.replace(/[^\d]/g, ""))}
              />
            </div>
            <div>
              <label className="text-xs font-medium text-slate-600">Transaction</label>
              <select
                className={input}
                value={form.transaction}
                onChange={(e) => setField("transaction", e.target.value)}
              >
                <option value="LOCATION">Location</option>
                <option value="VENTE">Vente</option>
              </select>
            </div>
          </div>

          <div>
            <label className="text-xs font-medium text-slate-600">Type de bien</label>
            <select
              className={input}
              value={form.type}
              onChange={(e) => setField("type", e.target.value)}
            >
              <option value="MAISON">Maison</option>
              <option value="APPARTEMENT">Appartement</option>
              <option value="STUDIO">Studio</option>
              <option value="TERRAIN">Terrain</option>
              <option value="COMMERCE">Commerce</option>
              <option value="AUTRE">Autre</option>
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-medium text-slate-600">Pièces</label>
              <input
                className={input}
                inputMode="numeric"
                placeholder="3"
                value={form.pieces}
                onChange={(e) => setField("pieces", e.target.value.replace(/[^\d]/g, ""))}
              />
            </div>
            <div>
              <label className="text-xs font-medium text-slate-600">Surface (m²)</label>
              <input
                className={input}
                inputMode="numeric"
                placeholder="80"
                value={form.surface}
                onChange={(e) => setField("surface", e.target.value.replace(/[^\d]/g, ""))}
              />
            </div>
          </div>

          <div className="flex items-center gap-2 text-slate-800 font-semibold text-sm pt-2">
            <MapPin className="w-4 h-4 text-orange-500" /> Localisation
          </div>

          <div>
            <label className="text-xs font-medium text-slate-600">Adresse / repère</label>
            <input
              className={input}
              placeholder="Rue, proche de…"
              value={form.adresse}
              onChange={(e) => setField("adresse", e.target.value)}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-medium text-slate-600">Ville</label>
              <input
                className={input}
                placeholder="Abidjan"
                value={form.ville}
                onChange={(e) => setField("ville", e.target.value)}
              />
            </div>
            <div>
              <label className="text-xs font-medium text-slate-600">Quartier</label>
              <input
                className={input}
                placeholder="Cocody, Yopougon…"
                value={form.quartier}
                onChange={(e) => setField("quartier", e.target.value)}
              />
            </div>
          </div>
          <div>
            <label className="text-xs font-medium text-slate-600">Village (optionnel)</label>
            <input
              className={input}
              placeholder="Si hors grande ville"
              value={form.village}
              onChange={(e) => setField("village", e.target.value)}
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-orange-500 hover:bg-orange-400 text-white px-4 py-3.5 font-bold flex items-center justify-center gap-2 disabled:opacity-60 shadow-lg shadow-orange-500/20"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" /> Enregistrement…
              </>
            ) : (
              "Enregistrer et continuer → Photos"
            )}
          </button>
          <p className="text-[11px] text-slate-400 text-center">
            Brouillon d&apos;abord. Vous ajoutez photos & vidéo à l&apos;étape suivante, puis vous
            publiez.
          </p>
        </form>
      )}

      {step === 2 && createdId && (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4 shadow-sm">
          <div className="rounded-xl bg-emerald-50 border border-emerald-100 px-3 py-2 text-sm text-emerald-900">
            Annonce créée en <strong>brouillon</strong>.
          </div>
          <p className="text-sm text-slate-700">
            Ajoutez <strong>plusieurs photos (optionnel)</strong> et <strong>1 vidéo</strong> pour une annonce
            professionnelle, puis passez le statut à <strong>Publié</strong>.
          </p>
          <button
            type="button"
            onClick={goMedias}
            className="w-full rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-semibold py-3.5"
          >
            Ajouter photos & vidéo
          </button>
          <button
            type="button"
            onClick={() => setStep(3)}
            className="w-full rounded-xl border border-slate-200 text-slate-700 font-medium py-3 hover:bg-slate-50"
          >
            Médias plus tard — voir la suite
          </button>
        </div>
      )}

      {step === 3 && createdId && (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/60 p-6 space-y-4 text-center">
          <Check className="w-12 h-12 text-emerald-600 mx-auto" />
          <h2 className="text-lg font-bold text-slate-900">Annonce prête à finaliser</h2>
          <p className="text-sm text-slate-600">
            Ouvrez la fiche pour les médias et le bouton Publier. Elle apparaîtra ensuite dans le
            catalogue public.
          </p>
          <div className="flex flex-col gap-2">
            <Link
              href={`/dashboard/biens/${createdId}`}
              className="rounded-xl bg-orange-500 text-white font-bold py-3.5"
            >
              Ouvrir ma fiche annonce
            </Link>
            <Link
              href="/dashboard/biens"
              className="rounded-xl border bg-white py-3 text-sm font-medium text-slate-700"
            >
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
