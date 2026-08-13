"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import Link from "next/link";
import { MapPin, Camera, WifiOff, Save } from "lucide-react";

const DRAFT_KEY = "ktp_bien_draft";

export default function NouveauBienPage() {
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);
  const [loading, setLoading] = useState(false);
  const [gpsLoading, setGpsLoading] = useState(false);
  const [error, setError] = useState("");
  const [offline, setOffline] = useState(false);
  const [photos, setPhotos] = useState<File[]>([]);
  const [previews, setPreviews] = useState<string[]>([]);
  const [videos, setVideos] = useState<File[]>([]);
  const videoRef = useRef<HTMLInputElement>(null);
  const [proprietaires, setProprietaires] = useState<{ id: string; nom: string; prenoms: string | null }[]>([]);
  const [form, setForm] = useState({
    titre: "", description: "", prix: "", type: "MAISON", sous_type: "STUDIO",
    transaction: "LOCATION", adresse: "", latitude: "", longitude: "", proprietaire_id: "",
  });

  useEffect(() => {
    setOffline(!navigator.onLine);
    const on = () => setOffline(false);
    const off = () => setOffline(true);
    window.addEventListener("online", on);
    window.addEventListener("offline", off);

    // Restore draft
    try {
      const raw = localStorage.getItem(DRAFT_KEY);
      if (raw) {
        const d = JSON.parse(raw);
        setForm((f) => ({ ...f, ...d }));
      }
    } catch {}

    const supabase = createClient();
    supabase.from("proprietaires").select("id, nom, prenoms").then(({ data }) => setProprietaires(data || []));

    return () => {
      window.removeEventListener("online", on);
      window.removeEventListener("offline", off);
    };
  }, []);

  // Auto-save draft offline
  useEffect(() => {
    const t = setTimeout(() => {
      try { localStorage.setItem(DRAFT_KEY, JSON.stringify(form)); } catch {}
    }, 500);
    return () => clearTimeout(t);
  }, [form]);

  function set(key: string, value: string) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  function captureGPS() {
    if (!navigator.geolocation) {
      setError("GPS non disponible sur cet appareil");
      return;
    }
    setGpsLoading(true);
    setError("");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        set("latitude", pos.coords.latitude.toFixed(6));
        set("longitude", pos.coords.longitude.toFixed(6));
        setGpsLoading(false);
      },
      () => {
        setError("Impossible d'obtenir la position GPS. Autorisez la localisation.");
        setGpsLoading(false);
      },
      { enableHighAccuracy: true, timeout: 15000 }
    );
  }

  function onVideos(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files || []).filter((f) => f.type.startsWith("video/"));
    setVideos((prev) => [...prev, ...files].slice(0, 3));
  }

  function onFiles(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    const next = [...photos, ...files].slice(0, 8);
    setPhotos(next);
    setPreviews(next.map((f) => URL.createObjectURL(f)));
  }

  async function handleSubmit(e: React.FormEvent, asDraft = true) {
    e.preventDefault();
    if (offline) {
      setError("Vous êtes hors ligne. Le brouillon est sauvegardé localement. Reconnectez-vous pour envoyer.");
      return;
    }
    setError("");
    setLoading(true);
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { setLoading(false); return; }

    const { data, error: err } = await supabase.from("biens").insert({
      titre: form.titre,
      description: form.description || null,
      prix: Number(form.prix),
      type: form.type,
      sous_type: form.sous_type,
      transaction: form.transaction,
      adresse: form.adresse,
      latitude: form.latitude ? Number(form.latitude) : null,
      longitude: form.longitude ? Number(form.longitude) : null,
      proprietaire_id: form.proprietaire_id,
      agent_id: user.id,
      status: asDraft ? "BROUILLON" : "EN_ATTENTE",
    }).select("id").single();

    if (err || !data) {
      setLoading(false);
      setError(err?.message || "Erreur");
      return;
    }

    // Upload photos
    for (let i = 0; i < photos.length; i++) {
      const file = photos[i];
      const ext = file.name.split(".").pop() || "jpg";
      const path = `${data.id}/${Date.now()}_${i}.${ext}`;
      const { error: upErr } = await supabase.storage.from("biens-photos").upload(path, file, { upsert: true });
      if (!upErr) {
        const { data: urlData } = supabase.storage.from("biens-photos").getPublicUrl(path);
        await supabase.from("photos_biens").insert({
          bien_id: data.id,
          url: urlData.publicUrl,
          storage_path: path,
          is_cover: i === 0,
          ordre: i,
        });
      }
    }

    // Upload videos (max 3)
    for (let i = 0; i < videos.length; i++) {
      const file = videos[i];
      const ext = file.name.split(".").pop() || "mp4";
      const path = `${data.id}/video_${Date.now()}_${i}.${ext}`;
      const bucket = "biens-videos";
      let upErr = (await supabase.storage.from(bucket).upload(path, file, { upsert: true })).error;
      // fallback same photos bucket if videos bucket missing
      if (upErr) {
        const alt = await supabase.storage.from("biens-photos").upload(path, file, { upsert: true });
        upErr = alt.error;
        if (!upErr) {
          const { data: urlData } = supabase.storage.from("biens-photos").getPublicUrl(path);
          await supabase.from("videos_biens").insert({
            bien_id: data.id,
            url: urlData.publicUrl,
            storage_path: path,
            titre: file.name,
            ordre: i,
          });
        }
      } else {
        const { data: urlData } = supabase.storage.from(bucket).getPublicUrl(path);
        await supabase.from("videos_biens").insert({
          bien_id: data.id,
          url: urlData.publicUrl,
          storage_path: path,
          titre: file.name,
          ordre: i,
        });
      }
    }

    // Log activity
    await supabase.from("journal_activites").insert({
      user_id: user.id,
      action: asDraft ? "BIEN_BROUILLON" : "BIEN_SOUMIS",
      entity_type: "bien",
      entity_id: data.id,
      details: { titre: form.titre },
    });

    localStorage.removeItem(DRAFT_KEY);
    setLoading(false);
    router.push(`/dashboard/biens`);
    router.refresh();
  }

  const maisonSubtypes = ["STUDIO", "2_PIECES", "3_PIECES", "VILLA", "DUPLEX"];
  const terrainSubtypes = ["RESIDENTIEL", "AGRICOLE", "COMMERCIAL"];

  return (
    <div className="max-w-2xl">
      <div className="mb-6">
        <Link href="/dashboard/biens" className="text-sm text-blue-600 hover:underline">← Retour</Link>
        <h1 className="text-2xl font-bold text-slate-900 mt-2">Ajouter un bien</h1>
        {offline && (
          <p className="mt-2 text-sm text-orange-600 flex items-center gap-2 bg-orange-50 border border-orange-200 rounded-xl px-3 py-2">
            <WifiOff className="w-4 h-4" /> Mode hors-ligne — brouillon sauvegardé sur l&apos;appareil
          </p>
        )}
      </div>

      <form className="bg-white rounded-2xl border border-slate-200 p-5 space-y-5">
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Titre *</label>
          <input required value={form.titre} onChange={(e) => set("titre", e.target.value)}
            className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-blue-500 outline-none text-base" placeholder="Studio moderne à Ebimpé" />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Description</label>
          <textarea value={form.description} onChange={(e) => set("description", e.target.value)} rows={3}
            className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-blue-500 outline-none resize-none text-base" />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Prix (FCFA) *</label>
            <input required type="number" inputMode="numeric" value={form.prix} onChange={(e) => set("prix", e.target.value)}
              className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-blue-500 outline-none text-base" />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Transaction *</label>
            <select value={form.transaction} onChange={(e) => set("transaction", e.target.value)}
              className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-blue-500 outline-none text-base">
              <option value="LOCATION">Location</option>
              <option value="VENTE">Vente</option>
            </select>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Type *</label>
            <select value={form.type} onChange={(e) => {
              set("type", e.target.value);
              set("sous_type", e.target.value === "MAISON" ? "STUDIO" : "RESIDENTIEL");
            }} className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-blue-500 outline-none text-base">
              <option value="MAISON">Maison</option>
              <option value="TERRAIN">Terrain</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Sous-type</label>
            <select value={form.sous_type} onChange={(e) => set("sous_type", e.target.value)}
              className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-blue-500 outline-none text-base">
              {(form.type === "MAISON" ? maisonSubtypes : terrainSubtypes).map((s) => (
                <option key={s} value={s}>{s.replace("_", " ")}</option>
              ))}
            </select>
          </div>
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Adresse *</label>
          <input required value={form.adresse} onChange={(e) => set("adresse", e.target.value)}
            className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-blue-500 outline-none text-base" placeholder="Anyama-Ebimpé..." />
        </div>

        {/* GPS */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <label className="text-sm font-medium text-slate-700">Coordonnées GPS</label>
            <button type="button" onClick={captureGPS} disabled={gpsLoading}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-blue-600 bg-blue-50 px-3 py-1.5 rounded-lg hover:bg-blue-100 disabled:opacity-50">
              <MapPin className="w-4 h-4" />
              {gpsLoading ? "Localisation..." : "GPS en 1 clic"}
            </button>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <input type="number" step="any" value={form.latitude} onChange={(e) => set("latitude", e.target.value)}
              className="w-full px-4 py-3 rounded-xl border border-slate-200 outline-none text-base" placeholder="Latitude" />
            <input type="number" step="any" value={form.longitude} onChange={(e) => set("longitude", e.target.value)}
              className="w-full px-4 py-3 rounded-xl border border-slate-200 outline-none text-base" placeholder="Longitude" />
          </div>
        </div>

        {/* Photos */}
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-2">Photos (max 8)</label>
          <input ref={fileRef} type="file" accept="image/*" capture="environment" multiple className="hidden" onChange={onFiles} />
          <input ref={videoRef} type="file" accept="video/*" multiple className="hidden" onChange={onVideos} />
          <button type="button" onClick={() => fileRef.current?.click()}
            className="w-full py-4 rounded-xl border-2 border-dashed border-slate-300 text-slate-600 flex flex-col items-center gap-2 hover:border-blue-400 hover:bg-blue-50 transition">
            <Camera className="w-8 h-8 text-slate-400" />
            <span className="text-sm font-medium">Importer photos (maison ou terrain)</span>
          </button>
          <button type="button" onClick={() => videoRef.current?.click()}
            className="w-full flex items-center justify-center gap-2 py-3 rounded-xl border-2 border-dashed border-slate-300 text-slate-600 hover:border-blue-400 hover:bg-blue-50 transition">
            <Camera className="w-5 h-5" />
            <span className="text-sm font-medium">Importer vidéos maison / terrain (max 3){videos.length ? ` — ${videos.length}` : ""}</span>
          </button>
          {previews.length > 0 && (
            <div className="grid grid-cols-4 gap-2 mt-3">
              {previews.map((src, i) => (
                // eslint-disable-next-line @next/next/no-img-element
                <img key={i} src={src} alt="" className="w-full aspect-square object-cover rounded-lg" />
              ))}
            </div>
          )}
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Propriétaire *</label>
          <select required value={form.proprietaire_id} onChange={(e) => set("proprietaire_id", e.target.value)}
            className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-blue-500 outline-none text-base">
            <option value="">Sélectionner...</option>
            {proprietaires.map((p) => (
              <option key={p.id} value={p.id}>{p.nom} {p.prenoms || ""}</option>
            ))}
          </select>
          <Link href="/dashboard/proprietaires" className="text-xs text-blue-600 mt-1 inline-block">+ Créer un propriétaire</Link>
        </div>

        {error && <div className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-xl px-4 py-3">{error}</div>}

        <div className="flex gap-3 pt-1">
          <button type="button" disabled={loading} onClick={(e) => handleSubmit(e, true)}
            className="flex-1 py-3.5 rounded-xl border border-slate-200 text-slate-700 font-medium hover:bg-slate-50 disabled:opacity-50 flex items-center justify-center gap-2">
            <Save className="w-4 h-4" /> Brouillon
          </button>
          <button type="button" disabled={loading} onClick={(e) => handleSubmit(e, false)}
            className="flex-1 py-3.5 rounded-xl bg-orange-500 text-white font-medium hover:bg-orange-600 disabled:opacity-50">
            {loading ? "Envoi..." : "Soumettre"}
          </button>
        </div>
      </form>
    </div>
  );
}
