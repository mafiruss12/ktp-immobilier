import { cookies } from "next/headers";
import { listBiens, listVisites, ensureProfile } from "@/lib/firebase/db";
import { VisitesManager } from "@/components/dashboard/visites-manager";
import {
  FB_EMAIL_COOKIE,
  FB_UID_COOKIE,
  getAdminEmails,
} from "@/lib/firebase/session";

export const dynamic = "force-dynamic";

export default async function VisitesPage() {
  const jar = await cookies();
  const uid = jar.get(FB_UID_COOKIE)?.value || "";
  const email = (jar.get(FB_EMAIL_COOKIE)?.value || "").toLowerCase();
  const profile = uid && email ? await ensureProfile(uid, email) : null;
  const role = String(
    profile?.role || (getAdminEmails().includes(email) ? "SUPER_ADMIN" : "CLIENT")
  );

  const visites = await listVisites(
    role === "CLIENT" || role === "INVESTISSEUR"
      ? { clientId: uid }
      : role === "AGENT"
        ? { agentId: uid }
        : undefined
  );
  // Catalogue public pour créer une demande (CLIENT) — pas « mes biens »
  const biens = (await listBiens()).filter((b) =>
    role === "SUPER_ADMIN" || role === "AGENT" || role === "PROPRIETAIRE"
      ? true
      : String(b.status) === "PUBLIE"
  );

  return (
    <div>
      <h1 className="text-2xl font-bold text-slate-900 mb-1">
        {role === "CLIENT" || role === "INVESTISSEUR" ? "Mes demandes de visite" : "Visites"}
      </h1>
      <p className="text-slate-500 text-sm mb-6">
        {role === "CLIENT" || role === "INVESTISSEUR"
          ? "Uniquement vos demandes. Les annonces choisies restent publiques."
          : "Créer et suivre les demandes de visite"}
      </p>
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
