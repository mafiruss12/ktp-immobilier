import Link from "next/link";
import { notFound } from "next/navigation";
import { getBien, listProprietaires } from "@/lib/firebase/db";
import { BienEditor } from "@/components/dashboard/bien-editor";
import { BienPhotos } from "@/components/dashboard/bien-photos";

export const dynamic = "force-dynamic";

export default async function BienDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const bien = await getBien(id);
  if (!bien) notFound();
  const props = await listProprietaires();

  return (
    <div>

      {/* Conseil post-création */}
      <div className="mb-4 rounded-xl border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-900">
        Bien enregistré. Ajoutez au moins <strong>6 photos</strong> et <strong>1 vidéo</strong>, puis passez le statut à <strong>Publié</strong> — publication immédiate, sans validation admin.
      </div>
      <Link href="/dashboard/biens" className="text-sm text-blue-600">← Biens</Link>
      <h1 className="text-2xl font-bold text-slate-900 mt-3 mb-1">Modifier le bien</h1>
      <p className="text-slate-500 text-sm mb-6">Modifications enregistrées dans Firebase</p>
      <BienEditor
        bien={{ ...bien, id: String(bien.id) }}
        proprietaires={props.map((p) => ({
          id: String(p.id),
          nom: p.nom as string | undefined,
          prenoms: p.prenoms as string | undefined,
        }))}
      />
      <BienPhotos bienId={String(bien.id)} />
    </div>
  );
}
