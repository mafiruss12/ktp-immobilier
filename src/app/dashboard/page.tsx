import Link from "next/link";
import { cookies } from "next/headers";
import {
  Building2,
  Calendar,
  FileText,
  TrendingUp,
  Users,
} from "lucide-react";
import {
  FB_EMAIL_COOKIE,
  FB_UID_COOKIE,
  getAdminEmails,
} from "@/lib/firebase/session";
import {
  ensureProfile,
  listBiens,
  listProprietaires,
  listVisites,
  seedDemoIfEmpty,
} from "@/lib/firebase/db";

export default async function DashboardPage() {
  const jar = await cookies();
  const uid = jar.get(FB_UID_COOKIE)?.value || "";
  const email = (jar.get(FB_EMAIL_COOKIE)?.value || "").toLowerCase();
  const profile = uid && email ? await ensureProfile(uid, email) : null;
  const role = String(
    profile?.role || (getAdminEmails().includes(email) ? "SUPER_ADMIN" : "CLIENT")
  );

  await seedDemoIfEmpty();

  const [biens, visites, proprietaires] = await Promise.all([
    listBiens(),
    listVisites(
      role === "CLIENT"
        ? { clientId: uid }
        : role === "AGENT"
          ? { agentId: uid }
          : undefined
    ),
    role === "SUPER_ADMIN" || role === "AGENT" ? listProprietaires() : Promise.resolve([]),
  ]);

  const stats = {
    biens: biens.length,
    enAttente: biens.filter((b) => b.status === "EN_ATTENTE").length,
    publies: biens.filter((b) => b.status === "PUBLIE").length,
    visites: visites.length,
    proprietaires: proprietaires.length,
  };

  const cards =
    role === "SUPER_ADMIN"
      ? [
          { label: "Total biens", value: stats.biens, icon: Building2, href: "/dashboard/biens", color: "bg-blue-500" },
          { label: "En attente validation", value: stats.enAttente, icon: FileText, href: "/dashboard/annonces", color: "bg-orange-500" },
          { label: "Biens publiés", value: stats.publies, icon: TrendingUp, href: "/dashboard/biens", color: "bg-emerald-500" },
          { label: "Visites en cours", value: stats.visites, icon: Calendar, href: "/dashboard/visites", color: "bg-violet-500" },
          { label: "Propriétaires", value: stats.proprietaires, icon: Users, href: "/dashboard/proprietaires", color: "bg-cyan-500" },
        ]
      : role === "AGENT"
        ? [
            { label: "Mes biens", value: stats.biens, icon: Building2, href: "/dashboard/biens", color: "bg-blue-500" },
            { label: "Mes visites", value: stats.visites, icon: Calendar, href: "/dashboard/visites", color: "bg-violet-500" },
            { label: "Mes propriétaires", value: stats.proprietaires, icon: Users, href: "/dashboard/proprietaires", color: "bg-cyan-500" },
          ]
        : [
            { label: "Mes demandes de visite", value: stats.visites, icon: Calendar, href: "/dashboard/visites", color: "bg-violet-500" },
          ];

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-slate-900">
          Bonjour, {String(profile?.full_name || "Utilisateur").split(" ")[0]} 👋
        </h1>
        <p className="text-slate-500 mt-1">
          {role === "SUPER_ADMIN" && "Tableau de bord administrateur — Firebase"}
          {role === "AGENT" && `Espace agent ${profile?.agent_code || ""}`}
          {role === "CLIENT" && "Votre espace client"}
        </p>
        <p className="text-xs text-emerald-600 mt-2">Backend : Firebase (Auth + Firestore)</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {cards.map((c) => (
          <Link
            key={c.href + c.label}
            href={c.href}
            className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm hover:shadow-md transition"
          >
            <div className="flex items-center gap-3">
              <div className={`w-11 h-11 rounded-xl ${c.color} text-white flex items-center justify-center`}>
                <c.icon className="w-5 h-5" />
              </div>
              <div>
                <p className="text-sm text-slate-500">{c.label}</p>
                <p className="text-2xl font-bold text-slate-900">{c.value}</p>
              </div>
            </div>
          </Link>
        ))}
      </div>

      <div className="mt-8 rounded-2xl border border-slate-200 bg-white p-5">
        <h2 className="font-semibold text-slate-900 mb-3">Biens récents</h2>
        {biens.length === 0 ? (
          <p className="text-slate-500 text-sm">Aucun bien pour le moment.</p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {biens.slice(0, 8).map((b) => (
              <li key={String(b.id)} className="py-3 flex items-center justify-between gap-3">
                <div>
                  <p className="font-medium text-slate-800">{String(b.titre || "Sans titre")}</p>
                  <p className="text-xs text-slate-500">
                    {String(b.adresse || "")} · {String(b.status || "")}
                  </p>
                </div>
                <span className="text-sm font-semibold text-blue-600">
                  {typeof b.prix === "number" ? `${b.prix.toLocaleString("fr-FR")} FCFA` : ""}
                </span>
              </li>
            ))}
          </ul>
        )}
        <Link href="/dashboard/biens" className="inline-block mt-3 text-sm text-blue-600 font-medium">
          Voir tous les biens →
        </Link>
      </div>
    </div>
  );
}
