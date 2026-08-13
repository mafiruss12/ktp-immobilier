import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { formatPrice } from "@/lib/utils";
import { DemandeVisiteBtn } from "../demande-visite-btn";

export const dynamic = "force-dynamic";

type Photo = { url: string; is_cover?: boolean; ordre?: number };
type Video = { url: string; titre?: string | null; ordre?: number };

export default async function AnnonceDetailPage({
  params,
}: {
  params: Promise<{ id: string }> | { id: string };
}) {
  const resolved = await Promise.resolve(params);
  const id = String(resolved?.id || "").trim();
  if (!id) notFound();

  const supabase = await createClient();

  // 1) Bien + photos uniquement (ne doit jamais planter si videos_biens n'existe pas)
  const { data: bien, error } = await supabase
    .from("biens")
    .select(
      "id, titre, prix, type, sous_type, transaction, description, status, photos_biens(url, is_cover, ordre)"
    )
    .eq("id", id)
    .maybeSingle();

  if (error) {
    console.error("[annonce-detail]", error.message);
  }

  // Publie uniquement pour les visiteurs ; si pas trouvé → 404 métier (pas crash)
  if (!bien || (bien as { status?: string }).status !== "PUBLIE") {
    notFound();
  }

  // 2) Vidéos optionnelles (table peut être absente)
  let videos: Video[] = [];
  try {
    const { data: vids, error: vErr } = await supabase
      .from("videos_biens")
      .select("url, titre, ordre")
      .eq("bien_id", id)
      .order("ordre", { ascending: true });
    if (!vErr && vids) videos = vids as Video[];
  } catch {
    videos = [];
  }

  const photos = ([...((bien as { photos_biens?: Photo[] }).photos_biens || [])] as Photo[]).sort(
    (a, b) => (a.ordre ?? 0) - (b.ordre ?? 0)
  );
  const cover = photos.find((p) => p.is_cover)?.url || photos[0]?.url;

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="bg-white border-b sticky top-0 z-40">
        <div className="max-w-3xl mx-auto px-4 h-14 flex items-center justify-between">
          <Link href="/annonces" className="text-sm font-medium text-blue-700 hover:underline">
            ← Retour aux annonces
          </Link>
          <span className="font-semibold text-blue-900 text-sm">KTP Immobilier</span>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 py-6 space-y-6">
        <div className="rounded-2xl overflow-hidden bg-slate-200 aspect-video relative">
          {cover ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={cover} alt={bien.titre} className="w-full h-full object-cover" />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-slate-400 text-sm">
              Pas de photo
            </div>
          )}
        </div>

        {photos.length > 1 && (
          <div className="grid grid-cols-4 gap-2">
            {photos.map((p, i) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img key={i} src={p.url} alt="" className="aspect-square object-cover rounded-xl" />
            ))}
          </div>
        )}

        {videos.length > 0 && (
          <div className="space-y-3">
            <h2 className="font-semibold text-slate-900">Vidéos</h2>
            {videos.map((v, i) => (
              <video key={i} controls className="w-full rounded-xl bg-black" src={v.url} />
            ))}
          </div>
        )}

        <div className="bg-white rounded-2xl border p-5 space-y-3">
          <div className="flex flex-wrap gap-2 text-xs font-medium">
            <span className="px-2 py-1 rounded-lg bg-blue-50 text-blue-700">{bien.transaction}</span>
            <span className="px-2 py-1 rounded-lg bg-slate-100 text-slate-700">{bien.type}</span>
            {bien.sous_type && (
              <span className="px-2 py-1 rounded-lg bg-slate-100 text-slate-600">
                {String(bien.sous_type).replace("_", " ")}
              </span>
            )}
          </div>
          <h1 className="text-2xl font-bold text-slate-900">{bien.titre}</h1>
          <p className="text-xl font-semibold text-orange-600">{formatPrice(Number(bien.prix))}</p>
          {bien.description && (
            <div>
              <h2 className="text-sm font-semibold text-slate-800 mb-1">Description</h2>
              <p className="text-slate-600 text-sm whitespace-pre-wrap leading-relaxed">
                {bien.description}
              </p>
            </div>
          )}
          <p className="text-xs text-slate-400">
            La localisation exacte et les coordonnées du propriétaire sont communiquées uniquement
            après validation d&apos;une demande de visite.
          </p>
        </div>

        <div className="bg-white rounded-2xl border p-4 space-y-2">
          <DemandeVisiteBtn bienId={bien.id} />
        </div>
      </main>
    </div>
  );
}
