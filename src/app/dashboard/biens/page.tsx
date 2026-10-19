import Link from "next/link";
import { cookies } from "next/headers";
import { listBiens } from "@/lib/firebase/db";
import { BiensListClient } from "@/components/dashboard/biens-list-client";
import {
  FB_EMAIL_COOKIE,
  FB_UID_COOKIE,
  getAdminEmails,
} from "@/lib/firebase/session";
import { ensureProfile } from "@/lib/firebase/db";

export const dynamic = "force-dynamic";

function owns(b: Record<string, unknown>, uid: string, email: string) {
  return (
    b.owner_user_id === uid ||
    b.created_by === uid ||
    b.proprietaire_id === uid ||
    b.agent_id === uid ||
    (email && String(b.owner_email || "").toLowerCase() === email)
  );
}

export default async function BiensPage() {
  const jar = await cookies();
  const uid = jar.get(FB_UID_COOKIE)?.value || "";
  const email = (jar.get(FB_EMAIL_COOKIE)?.value || "").toLowerCase();
  const profile = uid && email ? await ensureProfile(uid, email) : null;
  const role = String(
    profile?.role || (getAdminEmails().includes(email) ? "SUPER_ADMIN" : "CLIENT")
  );

  let biens = await listBiens();
  if (role === "PROPRIETAIRE" || role === "AGENT") {
    biens = biens.filter((b) => owns(b as Record<string, unknown>, uid, email));
  } else if (role === "CLIENT" || role === "INVESTISSEUR") {
    biens = biens.filter((b) => String(b.status) === "PUBLIE");
  }

  const canCreate = ["SUPER_ADMIN", "AGENT", "PROPRIETAIRE"].includes(role);

  return (
    <div>
      <div className="flex items-center justify-between mb-6 gap-3 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            {role === "PROPRIETAIRE" ? "Mes biens" : "Biens"}
          </h1>
          <p className="text-slate-500 text-sm">
            {role === "PROPRIETAIRE"
              ? "Ajoutez, modifiez et suivez vos annonces"
              : "Ajouter, modifier ou supprimer des biens"}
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
        initialBiens={biens.map((b) => ({
          id: String(b.id),
          titre: String(b.titre || ""),
          status: String(b.status || ""),
          prix: Number(b.prix) || 0,
          transaction: String(b.transaction || ""),
          type: String(b.type || ""),
          adresse: String(b.adresse || ""),
          ville: b.ville ? String(b.ville) : undefined,
        }))}
      />
    </div>
  );
}
