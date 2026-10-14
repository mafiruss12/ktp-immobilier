"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";

type Bien = Record<string, unknown> & { id: string };

const MIN_PHOTOS = 6;

export function BienEditor({
  bien,
  proprietaires,
}: {
  bien: Bien;
  proprietaires: { id: string; nom?: string; prenoms?: string }[];
}) {
  const router = useRouter();
  const [form, setForm] = useState({
    titre: String(bien.titre || ""),
    description: String(bien.description || ""),
    prix: String(bien.prix ?? ""),
    type: String(bien.type || "MAISON"),
    transaction: String(bien.transaction || "LOCATION"),
    adresse: String(bien.adresse || ""),
    status: String(bien.status || "BROUILLON"),
    proprietaire_id: String(bien.proprietaire_id || ""),
    latitude: bien.latitude != null ? String(bien.latitude) : "",
    longitude: bien.longitude != null ? String(bien.longitude) : "",
  });
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiAnalyse, setAiAnalyse] = useState("");

  async function countMedia() {
    try {
      const res = await fetch(`/api/biens/${bien.id}/photos`, { credentials: "include" });
      const json = await res.json();
      const list = (json.photos || []) as { type?: string; url?: string }[];
      const images = list.filter((p) => String(p.type || "image") !== "video");
      const videos = list.filter((p) => String(p.type) === "video");
      return {
        images,
        videos,
        imageUrls: images.map((p) => p.url).filter(Boolean) as string[],
        videoUrl: videos[0]?.url || "",
      };
    } catch {
      return { images: [], videos: [], imageUrls: [] as string[], videoUrl: "" };
    }
  }

  async function save(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setMsg("");
    setErr("");

    if (form.status === "PUBLIE") {
      const media = await countMedia();
      if (media.images.length < MIN_PHOTOS || media.videos.length < 1) {
        setErr(
          `Publication impossible : il faut au moins ${MIN_PHOTOS} photos et 1 vidéo (actuellement ${media.images.length} photo(s), ${media.videos.length} vidéo(s)).`
        );
        setLoading(false);
        return;
      }
    }

    const res = await fetch(`/api/biens/${bien.id}`, {
      method: "PATCH",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...form,
        prix: Number(form.prix) || 0,
        proprietaire_id: form.proprietaire_id || null,
        latitude: form.latitude === "" ? null : Number(form.latitude),
        longitude: form.longitude === "" ? null : Number(form.longitude),
      }),
    });
    const json = await res.json();
    setLoading(false);
    if (!res.ok) {
      setErr(json.error || "Enregistrement impossible");
      return;
    }
    setMsg("Enregistré");
    router.refresh();
  }

  async function remove() {
    if (!confirm("Supprimer ce bien ?")) return;
    setLoading(true);
    const res = await fetch(`/api/biens/${bien.id}`, {
      method: "DELETE",
      credentials: "include",
    });
    setLoading(false);
    if (!res.ok) {
      setErr("Suppression impossible");
      return;
    }
    router.push("/dashboard/biens");
    router.refresh();
  }

  async function generateAi() {
    setAiLoading(true);
    setErr("");
    setAiAnalyse("");
    try {
      const media = await countMedia();
      const res = await fetch("/api/ia/generer-annonce", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          titre: form.titre,
          adresse: form.adresse,
          type: form.type,
          transaction: form.transaction,
          prix: form.prix,
          description: form.description,
          image_urls: media.imageUrls,
          video_url: media.videoUrl,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setErr(json.error || "IA indisponible");
        setAiLoading(false);
        return;
      }
      if (json.titre) setForm((f) => ({ ...f, titre: String(json.titre) }));
      if (json.description) setForm((f) => ({ ...f, description: String(json.description) }));
      if (json.analyse) setAiAnalyse(String(json.analyse));
      setMsg(
        json.source === "gemini"
          ? "Titre & description proposés par l'IA (photos analysées si disponibles)"
          : "Titre & description proposés (mode local)"
      );
    } catch {
      setErr("Erreur réseau IA");
    }
    setAiLoading(false);
  }

  return (
    <form onSubmit={save} className="space-y-3 max-w-2xl">
      {msg ? <p className="text-sm text-emerald-600 bg-emerald-50 p-2 rounded-lg">{msg}</p> : null}
      {err ? <p className="text-sm text-red-600 bg-red-50 p-2 rounded-lg">{err}</p> : null}

      <div className="flex flex-wrap gap-2 items-center justify-between">
        <p className="text-xs text-slate-500">
          L&apos;IA peut proposer un titre et une description à partir des infos et des photos.
        </p>
        <button
          type="button"
          onClick={generateAi}
          disabled={aiLoading}
          className="rounded-xl bg-violet-600 text-white px-4 py-2 text-sm font-medium disabled:opacity-60"
        >
          {aiLoading ? "Analyse IA…" : "✨ Proposer titre + description"}
        </button>
      </div>
      {aiAnalyse ? (
        <div className="rounded-xl border border-violet-100 bg-violet-50/60 p-3 text-sm text-slate-700">
          <p className="text-xs font-semibold text-violet-700 mb-1">Analyse IA des médias</p>
          <p className="whitespace-pre-wrap">{aiAnalyse}</p>
        </div>
      ) : null}

      <label className="block text-sm">
        <span className="text-slate-500">Titre</span>
        <input
          className="mt-1 w-full border rounded-xl px-3 py-2"
          value={form.titre}
          onChange={(e) => setForm({ ...form, titre: e.target.value })}
          required
        />
      </label>
      <label className="block text-sm">
        <span className="text-slate-500">Description</span>
        <textarea
          className="mt-1 w-full border rounded-xl px-3 py-2 min-h-[140px]"
          value={form.description}
          onChange={(e) => setForm({ ...form, description: e.target.value })}
        />
      </label>
      <label className="block text-sm">
        <span className="text-slate-500">Prix (FCFA)</span>
        <input
          className="mt-1 w-full border rounded-xl px-3 py-2"
          value={form.prix}
          onChange={(e) => setForm({ ...form, prix: e.target.value })}
        />
      </label>
      <label className="block text-sm">
        <span className="text-slate-500">Adresse</span>
        <input
          className="mt-1 w-full border rounded-xl px-3 py-2"
          value={form.adresse}
          onChange={(e) => setForm({ ...form, adresse: e.target.value })}
        />
      </label>
      <div className="grid sm:grid-cols-3 gap-3">
        <select
          className="border rounded-xl px-3 py-2"
          value={form.type}
          onChange={(e) => setForm({ ...form, type: e.target.value })}
        >
          <option value="MAISON">Maison</option>
          <option value="TERRAIN">Terrain</option>
        </select>
        <select
          className="border rounded-xl px-3 py-2"
          value={form.transaction}
          onChange={(e) => setForm({ ...form, transaction: e.target.value })}
        >
          <option value="LOCATION">Location</option>
          <option value="VENTE">Vente</option>
        </select>
        <select
          className="border rounded-xl px-3 py-2"
          value={form.status}
          onChange={(e) => setForm({ ...form, status: e.target.value })}
        >
          <option value="BROUILLON">Brouillon</option>
          <option value="EN_ATTENTE">En attente</option>
          <option value="VALIDE">Validé</option>
          <option value="PUBLIE">Publié</option>
          <option value="LOUE">Loué</option>
          <option value="VENDU">Vendu</option>
          <option value="ARCHIVE">Archivé</option>
        </select>
      </div>
      <div className="grid sm:grid-cols-2 gap-3">
        <label className="block text-sm">
          <span className="text-slate-500">Latitude</span>
          <input
            className="mt-1 w-full border rounded-xl px-3 py-2"
            value={form.latitude}
            onChange={(e) => setForm({ ...form, latitude: e.target.value })}
            placeholder="5.49"
          />
        </label>
        <label className="block text-sm">
          <span className="text-slate-500">Longitude</span>
          <input
            className="mt-1 w-full border rounded-xl px-3 py-2"
            value={form.longitude}
            onChange={(e) => setForm({ ...form, longitude: e.target.value })}
            placeholder="-4.08"
          />
        </label>
      </div>
      <label className="block text-sm">
        <span className="text-slate-500">Propriétaire</span>
        <select
          className="mt-1 w-full border rounded-xl px-3 py-2"
          value={form.proprietaire_id}
          onChange={(e) => setForm({ ...form, proprietaire_id: e.target.value })}
        >
          <option value="">— Aucun —</option>
          {proprietaires.map((p) => (
            <option key={p.id} value={p.id}>
              {p.nom || ""} {p.prenoms || ""}
            </option>
          ))}
        </select>
      </label>
      <div className="flex flex-wrap gap-3 pt-2">
        <button
          type="submit"
          disabled={loading}
          className="rounded-xl bg-blue-600 text-white px-5 py-2.5 font-medium disabled:opacity-60"
        >
          {loading ? "…" : "Enregistrer"}
        </button>
        <button
          type="button"
          onClick={remove}
          disabled={loading}
          className="rounded-xl border border-red-200 text-red-600 px-4 py-2.5"
        >
          Supprimer
        </button>
      </div>
    </form>
  );
}
