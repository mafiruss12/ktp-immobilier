import { listBiens, listVisites } from "@/lib/firebase/db";
import { VisitesManager } from "@/components/dashboard/visites-manager";

export const dynamic = "force-dynamic";

export default async function VisitesPage() {
  const [visites, biens] = await Promise.all([listVisites(), listBiens()]);
  return (
    <div>
      <h1 className="text-2xl font-bold text-slate-900 mb-1">Visites</h1>
      <p className="text-slate-500 text-sm mb-6">Créer et suivre les demandes de visite</p>
      <VisitesManager
        initial={visites.map((v) => ({
          id: String(v.id),
          bien_id: v.bien_id as string | undefined,
          status: v.status as string | undefined,
          notes_client: v.notes_client as string | undefined,
          date_souhaitee: v.date_souhaitee as string | undefined,
          client_name: v.client_name as string | undefined,
          client_phone: v.client_phone as string | undefined,
        }))}
        biens={biens.map((b) => ({ id: String(b.id), titre: b.titre as string | undefined }))}
      />
    </div>
  );
}
