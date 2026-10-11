import { listProprietaires } from "@/lib/firebase/db";
import { ProprietairesManager } from "@/components/dashboard/proprietaires-manager";

export const dynamic = "force-dynamic";

export default async function ProprietairesPage() {
  const rows = await listProprietaires();
  return (
    <div>
      <h1 className="text-2xl font-bold text-slate-900 mb-1">Propriétaires</h1>
      <p className="text-slate-500 text-sm mb-6">Ajouter, modifier ou supprimer</p>
      <ProprietairesManager
        initial={rows.map((p) => ({
          id: String(p.id),
          nom: p.nom as string | undefined,
          prenoms: p.prenoms as string | undefined,
          telephone: p.telephone as string | undefined,
          whatsapp: p.whatsapp as string | undefined,
          adresse: p.adresse as string | undefined,
          niveau_fiabilite: p.niveau_fiabilite as string | undefined,
        }))}
      />
    </div>
  );
}
