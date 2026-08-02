import { createClient } from "@/lib/supabase/server";
import { formatPrice } from "@/lib/utils";
import Link from "next/link";
import { MapPin } from "lucide-react";

export default async function AnnoncesPubliquesPage() {
  const supabase = await createClient();
  const { data: biens } = await supabase
    .from("biens")
    .select("*, photos_biens(url, is_cover)")
    .eq("status", "PUBLIE")
    .order("published_at", { ascending: false });

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="bg-white border-b sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 h-14 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-blue-600 text-white flex items-center justify-center font-bold text-xs">KTP</div>
            <span className="font-semibold text-blue-900">KTP Immobilier</span>
          </Link>
          <div className="flex gap-3">
            <Link href="/auth/login" className="text-sm font-medium text-slate-600 hover:text-blue-600">Connexion</Link>
            <Link href="/auth/register" className="text-sm font-medium px-3 py-1.5 rounded-lg bg-orange-500 text-white hover:bg-orange-600">S&apos;inscrire</Link>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-8">
        <h1 className="text-2xl font-bold text-slate-900 mb-2">Annonces publiées</h1>
        <p className="text-slate-500 mb-8">Anyama-Ebimpé et environs — biens vérifiés</p>

        {!biens?.length ? (
          <div className="bg-white rounded-2xl border p-12 text-center text-slate-500">
            Aucune annonce publiée pour le moment.
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {biens.map((b) => {
              const cover = b.photos_biens?.find((p: { is_cover: boolean }) => p.is_cover)?.url || b.photos_biens?.[0]?.url;
              return (
                <div key={b.id} className="bg-white rounded-2xl border border-slate-200 overflow-hidden hover:shadow-lg transition">
                  <div className="aspect-[16/10] bg-slate-100">
                    {cover ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={cover} alt="" className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-4xl text-slate-300">🏠</div>
                    )}
                  </div>
                  <div className="p-4">
                    <div className="flex items-start justify-between gap-2">
                      <h2 className="font-semibold text-slate-900 line-clamp-1">{b.titre}</h2>
                      <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 shrink-0">
                        {b.transaction}
                      </span>
                    </div>
                    <p className="text-sm text-slate-500 flex items-center gap-1 mt-1">
                      <MapPin className="w-3.5 h-3.5" /> {b.adresse}
                    </p>
                    <p className="text-lg font-bold text-blue-700 mt-2">{formatPrice(Number(b.prix))}</p>
                    <p className="text-xs text-slate-400 mt-1">{b.type}{b.sous_type ? ` · ${String(b.sous_type).replace("_", " ")}` : ""}</p>
                    <Link
                      href={`/auth/login?redirect=/dashboard/visites`}
                      className="mt-4 block w-full text-center py-2.5 rounded-xl bg-orange-500 text-white text-sm font-medium hover:bg-orange-600 transition"
                    >
                      Demander une visite
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
