import Link from "next/link";
import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { listBiens, ensureProfile, userOwnsBien } from "@/lib/firebase/db";
import { BiensListClient } from "@/components/dashboard/biens-list-client";
import {
  FB_EMAIL_COOKIE,
  FB_UID_COOKIE,
  getAdminEmails,
} from "@/lib/firebase/session";

export const dynamic = "force-dynamic";

export default async function BiensPage() {
  const jar = await cookies();
  const uid = jar.get(FB_UID_COOKIE)?.value || "";
  const email = (jar.get(FB_EMAIL_COOKIE)?.value || "").toLowerCase();
  const profile = uid && email ? await ensureProfile(uid, email) : null;
  const role = String(
    profile?.role || (getAdminEmails().includes(email) ? "SUPER_ADMIN" : "CLIENT")
  );

  // Chercheurs / investisseurs : pas d’espace « gestion des biens »
  if (role === "CLIENT" || role === "INVESTISSEUR") {
    redirect("/annonces");
  }

  let biens = await listBiens();
  if (role === "PROPRIETAIRE") {
    biens = biens.filter((b) => userOwnsBien(b as Record<string, unknown>, uid, email));
  } else if (role === "AGENT") {
    biens = biens.filter(
      (b) =>
        String(b.agent_id || "") === uid ||
        userOwnsBien(b as Record<string, unknown>, uid, email)
    );
  }
  // SUPER_ADMIN : tous les biens

  const canCreate = ["SUPER_ADMIN", "AGENT", "PROPRIETAIRE"].includes(role);

  return (
    <div>
      <div className="flex items-center justify-between mb-6 gap-3 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            {role === "PROPRIETAIRE" ? "Mes biens" : role === "AGENT" ? "Biens assignés" : "Tous les biens"}
          </h1>
          <p className="text-slate-500 text-sm">
            {role === "PROPRIETAIRE"
              ? "Uniquement les annonces que vous avez créées"
              : role === "SUPER_ADMIN"
                ? "Vue administrateur — tous les biens de la plateforme"
                : "Biens qui vous sont assignés"}
          </p>
        </div>
        {canCreate ? (
          <Link
            href="/dashboard/biens/nouveau"
            className="px-4 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700 shadow-md"
          >
            + Nouveau bien
          </Link>
        ) : null}
      </div>
      <BiensListClient
        initial={biens.map((b) => ({
          id: String(b.id),
          titre: String(b.titre || ""),
          status: String(b.status || ""),
          prix: Number(b.prix) || 0,
          transaction: String(b.transaction || ""),
          type: String(b.type || ""),
          adresse: String(b.adresse || ""),
        }))}
      />
    </div>
  );
}
