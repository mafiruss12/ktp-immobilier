"use client";

import Link from "next/link";
import { MapPin } from "lucide-react";
import { formatPrice } from "@/lib/utils";

type Bien = {
  id: string;
  titre: string;
  prix: number;
  type: string;
  transaction: string;
  adresse: string;
  status: string;
  latitude?: number | null;
  longitude?: number | null;
  photos_biens?: { url: string; is_cover: boolean }[];
  profiles?: { full_name: string; agent_code: string } | null;
};

export function BiensClient({
  biens,
  role,
  statusColors,
}: {
  biens: Bien[];
  role: string;
  statusColors: Record<string, string>;
}) {
  if (!biens.length) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center">
        <p className="text-slate-500">Aucun bien pour le moment.</p>
        {(role === "AGENT" || role === "SUPER_ADMIN") && (
          <Link href="/dashboard/biens/nouveau" className="inline-block mt-4 text-blue-600 font-medium hover:underline">
            Ajouter le premier bien →
          </Link>
        )}
      </div>
    );
  }

  return (
    <div className="grid gap-4">
      {biens.map((b) => {
        const cover = b.photos_biens?.find((p) => p.is_cover)?.url || b.photos_biens?.[0]?.url;
        return (
          <Link
            key={b.id}
            href={`/dashboard/biens/${b.id}`}
            className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 hover:shadow-md transition flex gap-4"
          >
            <div className="w-24 h-24 sm:w-32 sm:h-24 rounded-xl bg-slate-100 overflow-hidden shrink-0">
              {cover ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={cover} alt="" className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-slate-300 text-2xl">🏠</div>
              )}
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h3 className="font-semibold text-slate-900 truncate">{b.titre}</h3>
                  <p className="text-sm text-slate-500 flex items-center gap-1 mt-0.5">
                    <MapPin className="w-3.5 h-3.5" /> {b.adresse}
                  </p>
                </div>
                <span className={`text-xs font-medium px-2.5 py-1 rounded-full ${statusColors[b.status] || "bg-slate-100"}`}>
                  {b.status.replace("_", " ")}
                </span>
              </div>
              <div className="mt-2 flex flex-wrap gap-3 text-sm">
                <span className="font-bold text-blue-700">{formatPrice(Number(b.prix))}</span>
                <span className="text-slate-400">•</span>
                <span className="text-slate-600">{b.type} — {b.transaction}</span>
                {role === "SUPER_ADMIN" && b.profiles && (
                  <>
                    <span className="text-slate-400">•</span>
                    <span className="text-slate-500">{b.profiles.agent_code || b.profiles.full_name}</span>
                  </>
                )}
              </div>
              <p className="mt-2 text-xs font-medium text-blue-600">Appuyer pour modifier · supprimer · attribuer →</p>
            </div>
          </Link>
        );
      })}
    </div>
  );
}
