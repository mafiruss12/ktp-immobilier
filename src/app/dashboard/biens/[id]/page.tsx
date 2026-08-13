"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { Trash2, Save, UserCog } from "lucide-react";

type Agent = { id: string; full_name: string | null; agent_code: string | null; email: string | null };
type Proprietaire = { id: string; nom: string; prenoms: string | null };

const STATUSES = [
  "BROUILLON",
  "EN_ATTENTE",
  "VALIDE",
  "PUBLIE",
  "LOUE",
  "VENDU",
  "ARCHIVE",
] as const;

export default function EditBienPage() {
  const params = useParams();
  const router = useRouter();
  const bienId = String(params?.id || "");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState("");
  const [ok, setOk] = useState("");
  const [role, setRole] = useState<string>("CLIENT");
  const [agents, setAgents] = useState<Agent[]>([]);
  const [proprietaires, setProprietaires] = useState<Proprietaire[]>([]);
  const [photos, setPhotos] = useState<{ id: string; url: string; is_cover: boolean }[]>([]);

  const [form, setForm] = useState({
    titre: "",
    description: "",
    prix: "",
    type: "MAISON",
    sous_type: "STUDIO",
    transaction: "LOCATION",
    adresse: "",
    latitude: "",
    longitude: "",
    status: "BROUILLON",
    proprietaire_id: "",
    agent_id: "",
  });

  function set(key: string, value: string) {
    setForm((f) => ({ ...f, [key]: value }));
    setOk("");
  }

  useEffect(() => {
    if (!bienId) return;
    (async () => {
      setLoading(true);
      setError("");
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        router.push("/auth/login");
        return;
      }

      const { data: profile } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", user.id)
        .maybeSingle();
      const r = profile?.role || "CLIENT";
      setRole(r);

      const { data: bien, error: bErr } = await supabase
        .from("biens")
        .select("*, photos_biens(id, url, is_cover)")
        .eq("id", bienId)
        .maybeSingle();

      if (bErr || !bien) {
        setError(bErr?.message || "Bien introuvable");
        setLoading(false);
        return;
      }

      if (r === "AGENT" && bien.agent_id !== user.id) {
        setError("Vous n'avez pas accès à ce bien");
        setLoading(false);
        return;
      }

      setForm({
        titre: bien.titre || "",
        description: bien.description || "",
        prix: String(bien.prix ?? ""),
        type: bien.type || "MAISON",
        sous_type: bien.sous_type || "STUDIO",
        transaction: bien.transaction || "LOCATION",
        adresse: bien.adresse || "",
        latitude: bien.latitude != null ? String(bien.latitude) : "",
        longitude: bien.longitude != null ? String(bien.longitude) : "",
        status: bien.status || "BROUILLON",
        proprietaire_id: bien.proprietaire_id || "",
        agent_id: bien.agent_id || "",
      });
      setPhotos(
        (bien.photos_biens || []).map((p: { id: string; url: string; is_cover: boolean }) => ({
          id: p.id,
          url: p.url,
          is_cover: p.is_cover,
        }))
      );

      const { data: props } = await supabase.from("proprietaires").select("id, nom, prenoms");
      setProprietaires(props || []);

      if (r === "SUPER_ADMIN") {
        const { data: ag } = await supabase
          .from("profiles")
          .select("id, full_name, agent_code, email")
          .eq("role", "AGENT")
          .eq("is_active", true)
          .order("full_name");
        setAgents(ag || []);
      }

      setLoading(false);
    })();
  }, [bienId, router]);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError("");
    setOk("");
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      setSaving(false);
      return;
    }

    const payload: Record<string, unknown> = {
      titre: form.titre.trim(),
      description: form.description.trim() || null,
      prix: Number(form.prix),
      type: form.type,
      sous_type: form.sous_type,
      transaction: form.transaction,
      adresse: form.adresse.trim(),
      latitude: form.latitude ? Number(form.latitude) : null,
      longitude: form.longitude ? Number(form.longitude) : null,
      status: form.status,
      proprietaire_id: form.proprietaire_id || null,
    };

    if (role === "SUPER_ADMIN" && form.agent_id) {
      payload.agent_id = form.agent_id;
    }

    const { error: uErr } = await supabase.from("biens").update(payload).eq("id", bienId);
    if (uErr) {
      setError(uErr.message);
      setSaving(false);
      return;
    }

    try {
      await supabase.from("journal_activites").insert({
        user_id: user.id,
        action: "BIEN_MODIFIE",
        entity_type: "bien",
        entity_id: bienId,
        details: { titre: form.titre, status: form.status },
      });
    } catch {
      /* optional */
    }

    setOk("Modifications enregistrées");
    setSaving(false);
    router.refresh();
  }

  async function handleDelete() {
    if (!confirm("Supprimer définitivement ce bien et ses médias ?")) return;
    setDeleting(true);
    setError("");
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    // photos / videos rows cascade ideally; delete bien
    const { error: dErr } = await supabase.from("biens").delete().eq("id", bienId);
    if (dErr) {
      setError(dErr.message);
      setDeleting(false);
      return;
    }

    if (user) {
      try {
        await supabase.from("journal_activites").insert({
          user_id: user.id,
          action: "BIEN_SUPPRIME",
          entity_type: "bien",
          entity_id: bienId,
          details: { titre: form.titre },
        });
      } catch {
        /* */
      }
    }

    router.push("/dashboard/biens");
    router.refresh();
  }

  async function removePhoto(photoId: string) {
    if (!confirm("Supprimer cette photo ?")) return;
    const supabase = createClient();
    const { error: e } = await supabase.from("photos_biens").delete().eq("id", photoId);
    if (e) {
      setError(e.message);
      return;
    }
    setPhotos((prev) => prev.filter((p) => p.id !== photoId));
  }

  const maisonSubtypes = ["STUDIO", "2_PIECES", "3_PIECES", "VILLA", "DUPLEX"];
  const terrainSubtypes = ["RESIDENTIEL", "AGRICOLE", "COMMERCIAL"];
  const subtypes = form.type === "TERRAIN" ? terrainSubtypes : maisonSubtypes;

  if (loading) {
    return (
      <div className="max-w-2xl py-12 text-center text-slate-500 text-sm">Chargement du bien…</div>
    );
  }

  if (error && !form.titre) {
    return (
      <div className="max-w-2xl">
        <Link href="/dashboard/biens" className="text-sm text-blue-600 hover:underline">
          ← Retour
        </Link>
        <p className="mt-4 text-red-600 text-sm">{error}</p>
      </div>
    );
  }

  return (
    <div className="max-w-2xl">
      <div className="mb-6 flex flex-wrap items-start justify-between gap-3">
        <div>
          <Link href="/dashboard/biens" className="text-sm text-blue-600 hover:underline">
            ← Retour aux biens
          </Link>
          <h1 className="text-2xl font-bold text-slate-900 mt-2">Modifier le bien</h1>
          <p className="text-slate-500 text-sm mt-1 line-clamp-1">{form.titre}</p>
        </div>
        <button
          type="button"
          onClick={handleDelete}
          disabled={deleting}
          className="inline-flex items-center gap-2 px-3 py-2 rounded-xl border border-red-200 text-red-600 text-sm font-medium hover:bg-red-50 disabled:opacity-50"
        >
          <Trash2 className="w-4 h-4" />
          {deleting ? "Suppression…" : "Supprimer"}
        </button>
      </div>

      <form onSubmit={handleSave} className="bg-white rounded-2xl border border-slate-200 p-5 space-y-5">
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Titre *</label>
          <input
            required
            value={form.titre}
            onChange={(e) => set("titre", e.target.value)}
            className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-blue-500 outline-none"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Description</label>
          <textarea
            rows={4}
            value={form.description}
            onChange={(e) => set("description", e.target.value)}
            className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-blue-500 outline-none"
          />
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Prix (FCFA) *</label>
            <input
              required
              type="number"
              min={0}
              value={form.prix}
              onChange={(e) => set("prix", e.target.value)}
              className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-blue-500 outline-none"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Statut</label>
            <select
              value={form.status}
              onChange={(e) => set("status", e.target.value)}
              className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-blue-500 outline-none"
            >
              {STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s.replace("_", " ")}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Type</label>
            <select
              value={form.type}
              onChange={(e) => {
                const t = e.target.value;
                set("type", t);
                set("sous_type", t === "TERRAIN" ? "RESIDENTIEL" : "STUDIO");
              }}
              className="w-full px-4 py-3 rounded-xl border border-slate-200 outline-none"
            >
              <option value="MAISON">Maison</option>
              <option value="TERRAIN">Terrain</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Sous-type</label>
            <select
              value={form.sous_type}
              onChange={(e) => set("sous_type", e.target.value)}
              className="w-full px-4 py-3 rounded-xl border border-slate-200 outline-none"
            >
              {subtypes.map((s) => (
                <option key={s} value={s}>
                  {s.replace("_", " ")}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Transaction</label>
            <select
              value={form.transaction}
              onChange={(e) => set("transaction", e.target.value)}
              className="w-full px-4 py-3 rounded-xl border border-slate-200 outline-none"
            >
              <option value="LOCATION">Location</option>
              <option value="VENTE">Vente</option>
            </select>
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Adresse</label>
          <input
            value={form.adresse}
            onChange={(e) => set("adresse", e.target.value)}
            className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-blue-500 outline-none"
          />
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Latitude</label>
            <input
              value={form.latitude}
              onChange={(e) => set("latitude", e.target.value)}
              className="w-full px-4 py-3 rounded-xl border border-slate-200 outline-none"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Longitude</label>
            <input
              value={form.longitude}
              onChange={(e) => set("longitude", e.target.value)}
              className="w-full px-4 py-3 rounded-xl border border-slate-200 outline-none"
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Propriétaire</label>
          <select
            value={form.proprietaire_id}
            onChange={(e) => set("proprietaire_id", e.target.value)}
            className="w-full px-4 py-3 rounded-xl border border-slate-200 outline-none"
          >
            <option value="">—</option>
            {proprietaires.map((p) => (
              <option key={p.id} value={p.id}>
                {p.nom} {p.prenoms || ""}
              </option>
            ))}
          </select>
        </div>

        {role === "SUPER_ADMIN" && (
          <div className="rounded-xl border border-blue-100 bg-blue-50/50 p-4 space-y-2">
            <label className="flex items-center gap-2 text-sm font-semibold text-blue-900">
              <UserCog className="w-4 h-4" /> Attribuer à un agent
            </label>
            <select
              value={form.agent_id}
              onChange={(e) => set("agent_id", e.target.value)}
              className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-white outline-none"
            >
              <option value="">— Sélectionner un agent —</option>
              {agents.map((a) => (
                <option key={a.id} value={a.id}>
                  {(a.agent_code || a.full_name || a.email || a.id).toString()}
                </option>
              ))}
            </select>
            <p className="text-xs text-slate-500">
              L&apos;agent pourra gérer ce bien dans « Mes biens ».
            </p>
          </div>
        )}

        {photos.length > 0 && (
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">Photos</label>
            <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
              {photos.map((p) => (
                <div key={p.id} className="relative group">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={p.url} alt="" className="aspect-square object-cover rounded-lg" />
                  <button
                    type="button"
                    onClick={() => removePhoto(p.id)}
                    className="absolute top-1 right-1 text-[10px] bg-red-600 text-white px-1.5 py-0.5 rounded opacity-90"
                  >
                    ✕
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {error && (
          <div className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-xl px-4 py-3">
            {error}
          </div>
        )}
        {ok && (
          <div className="text-sm text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-xl px-4 py-3">
            {ok}
          </div>
        )}

        <div className="flex gap-3 pt-1">
          <Link
            href="/dashboard/biens"
            className="flex-1 text-center py-3.5 rounded-xl border border-slate-200 text-slate-700 font-medium hover:bg-slate-50"
          >
            Annuler
          </Link>
          <button
            type="submit"
            disabled={saving}
            className="flex-1 py-3.5 rounded-xl bg-blue-600 text-white font-medium hover:bg-blue-700 disabled:opacity-50 inline-flex items-center justify-center gap-2"
          >
            <Save className="w-4 h-4" />
            {saving ? "Enregistrement…" : "Enregistrer"}
          </button>
        </div>
      </form>
    </div>
  );
}
