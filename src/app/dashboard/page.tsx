import Link from "next/link";
import { cookies } from "next/headers";
import {
  Building2,
  Calendar,
  FileText,
  TrendingUp,
  Users,
  Home,
  MessageSquare,
  Sparkles,
  PlusCircle,
  Wallet,
  Search,
  Bell,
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
  userOwnsBien,
} from "@/lib/firebase/db";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export default async function DashboardPage({
  searchParams,
}: {
  searchParams?: Promise<{ welcome?: string }> | { welcome?: string };
}) {
  const sp =
    searchParams && typeof (searchParams as Promise<unknown>).then === "function"
      ? await (searchParams as Promise<{ welcome?: string }>)
      : (searchParams as { welcome?: string } | undefined);
  const welcome = sp?.welcome === "1";

  const jar = await cookies();
  const uid = jar.get(FB_UID_COOKIE)?.value || "";
  const email = (jar.get(FB_EMAIL_COOKIE)?.value || "").toLowerCase();
  const profile = uid && email ? await ensureProfile(uid, email) : null;
  const role = String(
    profile?.role || (getAdminEmails().includes(email) ? "SUPER_ADMIN" : "CLIENT")
  );
  const displayName =
    (profile?.full_name && String(profile.full_name).split(" ")[0]) ||
    (email ? email.split("@")[0] : "Utilisateur");

  await seedDemoIfEmpty();

  const [biens, visites, proprietaires] = await Promise.all([
    listBiens(),
    listVisites(
      role === "CLIENT" || role === "INVESTISSEUR"
        ? { clientId: uid }
        : role === "AGENT"
          ? { agentId: uid }
          : undefined
    ),
    role === "SUPER_ADMIN" || role === "AGENT" ? listProprietaires() : Promise.resolve([]),
  ]);

  let mesBiens = biens;
  if (role === "PROPRIETAIRE" && uid) {
    mesBiens = biens.filter((b) =>
      userOwnsBien(b as Record<string, unknown>, uid, email)
    );
  } else if (role === "AGENT" && uid) {
    mesBiens = biens.filter(
      (b) =>
        String(b.agent_id || "") === uid ||
        userOwnsBien(b as Record<string, unknown>, uid, email)
    );
  }

  const publies = biens.filter((b) => String(b.status) === "PUBLIE");

  const stats = {
    biens: role === "PROPRIETAIRE" || role === "AGENT" ? mesBiens.length : publies.length,
    visites: visites.length,
    proprietaires: proprietaires.length,
  };

  const roleTitle: Record<string, string> = {
    SUPER_ADMIN: "Administration KTP",
    AGENT: "Espace agent",
    PROPRIETAIRE: "Espace propriétaire",
    INVESTISSEUR: "Espace investisseur",
    CLIENT: "Espace chercheur",
  };

  return (
    <div>
      {welcome ? (
        <div className="mb-6 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
          Bienvenue sur KTP Immobilier. Votre compte est prêt.
        </div>
      ) : null}

      <div className="mb-6">
        <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
          Bonjour, {displayName} 👋
        </h1>
        <p className="text-slate-500 text-sm mt-1">{roleTitle[role] || "Votre espace"}</p>
      </div>

      {/* Actions rapides */}
      <div className="mb-8">
        <h2 className="text-sm font-semibold text-slate-700 mb-3">Actions rapides</h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
          {(role === "CLIENT" || role === "INVESTISSEUR") && (
            <>
              <Quick href="/annonces" icon={<Search className="w-5 h-5" />} label="Parcourir les annonces" color="bg-blue-50 text-blue-700" />
              <Quick href="/" icon={<Sparkles className="w-5 h-5" />} label="Assistant IA" color="bg-violet-50 text-violet-700" />
              <Quick href="/dashboard/visites" icon={<Calendar className="w-5 h-5" />} label="Mes visites" color="bg-purple-50 text-purple-700" />
              <Quick href="/dashboard/messages" icon={<MessageSquare className="w-5 h-5" />} label="Chat" color="bg-sky-50 text-sky-700" />
              <Quick href="/invest" icon={<TrendingUp className="w-5 h-5" />} label="KTP Invest" color="bg-amber-50 text-amber-700" />
              <Quick href="/dashboard/parametres" icon={<Users className="w-5 h-5" />} label="Mon profil" color="bg-slate-50 text-slate-700" />
            </>
          )}
          {role === "PROPRIETAIRE" && (
            <>
              <Quick href="/dashboard/biens/nouveau" icon={<PlusCircle className="w-5 h-5" />} label="Publier un bien" color="bg-blue-50 text-blue-700" />
              <Quick href="/dashboard/biens" icon={<Building2 className="w-5 h-5" />} label="Mes biens" color="bg-indigo-50 text-indigo-700" />
              <Quick href="/dashboard/messages" icon={<MessageSquare className="w-5 h-5" />} label="Chat" color="bg-sky-50 text-sky-700" />
              <Quick href="/annonces" icon={<Home className="w-5 h-5" />} label="Site public" color="bg-emerald-50 text-emerald-700" />
            </>
          )}
          {(role === "SUPER_ADMIN" || role === "AGENT") && (
            <>
              <Quick href="/dashboard/biens" icon={<Building2 className="w-5 h-5" />} label="Biens" color="bg-blue-50 text-blue-700" />
              <Quick href="/dashboard/visites" icon={<Calendar className="w-5 h-5" />} label="Visites" color="bg-purple-50 text-purple-700" />
              <Quick href="/dashboard/utilisateurs" icon={<Users className="w-5 h-5" />} label="Utilisateurs" color="bg-slate-50 text-slate-700" />
              <Quick href="/dashboard/annonces" icon={<FileText className="w-5 h-5" />} label="Annonces" color="bg-amber-50 text-amber-700" />
            </>
          )}
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-8">
        {(role === "CLIENT" || role === "INVESTISSEUR") && (
          <Stat
            href="/dashboard/visites"
            icon={<Calendar className="w-6 h-6 text-purple-600" />}
            iconBg="bg-purple-100"
            label="Mes demandes de visite"
            value={stats.visites}
          />
        )}
        {role === "PROPRIETAIRE" && (
          <Stat
            href="/dashboard/biens"
            icon={<Building2 className="w-6 h-6 text-blue-600" />}
            iconBg="bg-blue-100"
            label="Mes biens"
            value={stats.biens}
          />
        )}
        {(role === "SUPER_ADMIN" || role === "AGENT") && (
          <>
            <Stat href="/dashboard/biens" icon={<Building2 className="w-6 h-6 text-blue-600" />} iconBg="bg-blue-100" label="Biens" value={stats.biens} />
            <Stat href="/dashboard/visites" icon={<Calendar className="w-6 h-6 text-purple-600" />} iconBg="bg-purple-100" label="Visites" value={stats.visites} />
            <Stat href="/dashboard/utilisateurs" icon={<Users className="w-6 h-6 text-slate-600" />} iconBg="bg-slate-100" label="Propriétaires" value={stats.proprietaires} />
          </>
        )}
      </div>

      {/* Annonces publiques — clairement pas « mes biens » */}
      {(role === "CLIENT" || role === "INVESTISSEUR") && (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between gap-2 mb-3">
            <div>
              <h2 className="font-semibold text-slate-900">Annonces à découvrir</h2>
              <p className="text-xs text-slate-500">
                Annonces publiques de la plateforme — ce ne sont pas vos biens
              </p>
            </div>
            <Link href="/annonces" className="text-sm text-blue-600 font-medium shrink-0">
              Tout voir →
            </Link>
          </div>
          <ul className="divide-y divide-slate-100">
            {publies.slice(0, 6).map((b) => (
              <li key={String(b.id)}>
                <Link
                  href={`/annonces/${b.id}`}
                  className="flex items-center justify-between gap-3 py-3 hover:bg-slate-50 rounded-lg px-1"
                >
                  <div className="min-w-0">
                    <p className="font-medium text-slate-900 truncate">
                      {String(b.titre || "Annonce")}
                    </p>
                    <p className="text-xs text-slate-500 truncate">
                      {[b.ville, b.quartier, b.adresse].filter(Boolean).join(" · ") ||
                        "Côte d'Ivoire"}
                    </p>
                  </div>
                  <p className="text-sm font-semibold text-blue-600 shrink-0">
                    {Number(b.prix || 0).toLocaleString("fr-FR")} FCFA
                  </p>
                </Link>
              </li>
            ))}
          </ul>
          {publies.length === 0 ? (
            <p className="text-sm text-slate-400 text-center py-4">
              Aucune annonce publique pour le moment.
            </p>
          ) : null}
        </div>
      )}

      {role === "PROPRIETAIRE" && mesBiens.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-6 text-center">
          <p className="text-slate-700 font-medium">Vous n’avez pas encore publié de bien</p>
          <Link
            href="/dashboard/biens/nouveau"
            className="inline-flex mt-4 rounded-xl bg-blue-600 text-white px-4 py-2.5 text-sm font-semibold"
          >
            Publier mon premier bien
          </Link>
        </div>
      ) : null}
    </div>
  );
}

function Quick({
  href,
  icon,
  label,
  color,
}: {
  href: string;
  icon: React.ReactNode;
  label: string;
  color: string;
}) {
  return (
    <Link
      href={href}
      className={`flex flex-col items-start gap-2 rounded-2xl border border-slate-200 p-4 hover:shadow-md transition ${color}`}
    >
      {icon}
      <span className="text-sm font-semibold leading-snug">{label}</span>
    </Link>
  );
}

function Stat({
  href,
  icon,
  iconBg,
  label,
  value,
}: {
  href: string;
  icon: React.ReactNode;
  iconBg: string;
  label: string;
  value: number;
}) {
  return (
    <Link
      href={href}
      className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm hover:shadow-md transition flex items-center gap-4"
    >
      <div className={`rounded-xl p-3 ${iconBg}`}>{icon}</div>
      <div>
        <p className="text-sm text-slate-500">{label}</p>
        <p className="text-2xl font-bold text-slate-900">{value}</p>
      </div>
    </Link>
  );
}
