import Link from "next/link";
import { cookies } from "next/headers";
import {
  Building2,
  Calendar,
  TrendingUp,
  Users,
  Home,
  MessageSquare,
  Sparkles,
  PlusCircle,
  Search,
  Bell,
  ArrowRight,
  Heart,
  Megaphone,
  BarChart3,
  FileText,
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
  listVisitesForOwner,
  listFavorites,
  getSearchPrefs,
  listNotifications,
  seedDemoIfEmpty,
  userOwnsBien,
  listCollection,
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

  const allBiens = await listBiens();
  const mesBiens =
    role === "PROPRIETAIRE" || role === "AGENT"
      ? allBiens.filter((b) =>
          role === "AGENT"
            ? String(b.agent_id || "") === uid ||
              userOwnsBien(b as Record<string, unknown>, uid, email)
            : userOwnsBien(b as Record<string, unknown>, uid, email)
        )
      : [];

  const mesVisites =
    role === "CLIENT" || role === "INVESTISSEUR"
      ? await listVisites({ clientId: uid })
      : role === "PROPRIETAIRE"
        ? await listVisitesForOwner(uid, email)
        : role === "AGENT"
          ? await listVisites({ agentId: uid })
          : await listVisites();

  const favoris =
    role === "CLIENT" || role === "INVESTISSEUR" ? await listFavorites(uid) : [];
  const prefs =
    role === "CLIENT" || role === "INVESTISSEUR" ? await getSearchPrefs(uid) : {};
  const notifs = uid ? await listNotifications(uid) : [];
  const unread = notifs.filter((n) => !n.read).length;
  const projetsInvest =
    role === "INVESTISSEUR" || role === "SUPER_ADMIN"
      ? await listCollection("projets_invest", 50)
      : [];
  const proprietaires =
    role === "SUPER_ADMIN" || role === "AGENT" ? await listProprietaires() : [];

  const publiesMine = mesBiens.filter((b) => String(b.status) === "PUBLIE").length;
  const brouillons = mesBiens.filter((b) => String(b.status) !== "PUBLIE").length;

  const roleTitle: Record<string, string> = {
    SUPER_ADMIN: "Administration KTP",
    AGENT: "Espace agent",
    PROPRIETAIRE: "Espace propriétaire — vos annonces",
    INVESTISSEUR: "Espace investisseur KTP Invest",
    CLIENT: "Espace chercheur de logement",
  };

  return (
    <div className="space-y-6">
      {welcome ? (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
          Bienvenue. Cet espace affiche <strong>uniquement vos données</strong> (visites, favoris,
          annonces publiées par vous). Le catalogue public est séparé.
        </div>
      ) : null}

      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
          Bonjour, {displayName} 👋
        </h1>
        <p className="text-slate-500 text-sm mt-1">{roleTitle[role] || "Votre espace"}</p>
      </div>

      {/* ========== CLIENT ========== */}
      {(role === "CLIENT") && (
        <>
          <Link
            href="/annonces"
            className="flex items-center gap-4 rounded-2xl bg-gradient-to-r from-blue-600 to-indigo-600 text-white p-5 shadow-lg shadow-blue-600/20 hover:from-blue-500 hover:to-indigo-500 transition"
          >
            <span className="rounded-xl bg-white/20 p-3">
              <Search className="w-7 h-7" />
            </span>
            <span className="flex-1">
              <span className="block text-lg font-bold">Chercher une annonce</span>
              <span className="block text-sm text-blue-100">
                Catalogue public — location & vente en Côte d&apos;Ivoire
              </span>
            </span>
            <ArrowRight className="w-5 h-5 opacity-80" />
          </Link>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <DashLink href="/dashboard/recherche" icon={<FileText className="w-5 h-5" />} title="Ma recherche" desc={prefs && (prefs as {ville?: string}).ville ? `Ville : ${(prefs as {ville?: string}).ville}` : "Budget, ville, type — à définir"} color="bg-slate-50 text-slate-800" />
            <DashLink href="/dashboard/favoris" icon={<Heart className="w-5 h-5" />} title="Mes favoris" desc={`${favoris.length} annonce(s) suivie(s)`} color="bg-rose-50 text-rose-800" />
            <DashLink href="/dashboard/visites" icon={<Calendar className="w-5 h-5" />} title="Mes demandes de visite" desc={mesVisites.length === 0 ? "Aucune — demandez depuis une annonce" : `${mesVisites.length} demande(s)`} color="bg-purple-50 text-purple-800" />
            <DashLink href="/dashboard/messages" icon={<MessageSquare className="w-5 h-5" />} title="Messages" desc="Échanges avec les agents" color="bg-sky-50 text-sky-800" />
            <DashLink href="/dashboard/notifications" icon={<Bell className="w-5 h-5" />} title="Alertes" desc={unread ? `${unread} non lue(s)` : "Aucune nouvelle alerte"} color="bg-amber-50 text-amber-800" />
            <DashLink href="/#assistant" icon={<Sparkles className="w-5 h-5" />} title="Assistant IA" desc="Aide à préciser votre besoin" color="bg-violet-50 text-violet-800" />
          </div>
        </>
      )}

      {/* ========== PROPRIETAIRE (+ agent similaire publication) ========== */}
      {(role === "PROPRIETAIRE" || role === "AGENT") && (
        <>
          {/* Phase D — action principale en évidence */}
          <Link
            href="/dashboard/biens/nouveau"
            className="flex items-center gap-4 rounded-2xl bg-gradient-to-r from-orange-500 to-amber-500 text-white p-5 shadow-lg shadow-orange-500/25 hover:from-orange-400 hover:to-amber-400 transition"
          >
            <span className="rounded-xl bg-white/20 p-3">
              <Megaphone className="w-7 h-7" />
            </span>
            <span className="flex-1">
              <span className="block text-lg font-bold">Faire une annonce</span>
              <span className="block text-sm text-orange-50">
                Publier un bien — photos, description, mise en ligne
              </span>
            </span>
            <PlusCircle className="w-6 h-6 opacity-90" />
          </Link>

          {/* Phase B — stats */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <Stat label="Mes annonces" value={mesBiens.length} href="/dashboard/biens" />
            <Stat label="Publiées" value={publiesMine} href="/dashboard/biens" />
            <Stat label="Brouillons" value={brouillons} href="/dashboard/biens" />
            <Stat label="Demandes reçues" value={mesVisites.length} href="/dashboard/visites" />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <DashLink href="/dashboard/biens" icon={<Building2 className="w-5 h-5" />} title="Mes annonces" desc="Modifier, médias, statut" color="bg-indigo-50 text-indigo-900" />
            <DashLink href="/dashboard/visites" icon={<Calendar className="w-5 h-5" />} title="Demandes de visite" desc="Sur vos biens uniquement" color="bg-purple-50 text-purple-900" />
            <DashLink href="/dashboard/messages" icon={<MessageSquare className="w-5 h-5" />} title="Messages" desc="Contacts liés à vos annonces" color="bg-sky-50 text-sky-900" />
            <DashLink href="/dashboard/notifications" icon={<Bell className="w-5 h-5" />} title="Alertes" desc={unread ? `${unread} non lue(s)` : "Nouvelles demandes"} color="bg-amber-50 text-amber-900" />
          </div>

          {mesBiens.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-orange-200 bg-orange-50/50 p-8 text-center">
              <Megaphone className="w-10 h-10 text-orange-500 mx-auto mb-3" />
              <p className="font-semibold text-slate-900">Aucune annonce sur votre compte</p>
              <p className="text-sm text-slate-600 mt-1">
                Le but de KTP Immobilier : publier vos biens pour trouver locataires ou acheteurs.
              </p>
              <Link
                href="/dashboard/biens/nouveau"
                className="inline-flex mt-4 rounded-xl bg-orange-500 text-white px-5 py-2.5 text-sm font-bold"
              >
                Faire ma première annonce
              </Link>
            </div>
          ) : (
            <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
              <div className="px-4 py-3 border-b flex justify-between items-center">
                <h2 className="font-semibold text-slate-900">Vos dernières annonces</h2>
                <Link href="/dashboard/biens" className="text-sm text-blue-600 font-medium">
                  Tout voir
                </Link>
              </div>
              <ul className="divide-y">
                {mesBiens.slice(0, 6).map((b) => (
                  <li key={String(b.id)}>
                    <Link
                      href={`/dashboard/biens/${b.id}`}
                      className="flex justify-between gap-3 px-4 py-3 hover:bg-slate-50"
                    >
                      <span className="font-medium text-slate-900 truncate">
                        {String(b.titre || "Sans titre")}
                      </span>
                      <span className="text-xs shrink-0 text-slate-500">{String(b.status)}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </>
      )}

      {/* ========== INVESTISSEUR ========== */}
      {role === "INVESTISSEUR" && (
        <>
          <Link
            href="/dashboard/invest"
            className="flex items-center gap-4 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 text-white p-5 shadow-lg hover:from-emerald-500 transition"
          >
            <span className="rounded-xl bg-white/20 p-3">
              <TrendingUp className="w-7 h-7" />
            </span>
            <span className="flex-1">
              <span className="block text-lg font-bold">Mon portefeuille KTP Invest</span>
              <span className="block text-sm text-emerald-100">
                {projetsInvest.length} projet(s) — suivi & documents
              </span>
            </span>
            <ArrowRight className="w-5 h-5" />
          </Link>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <DashLink href="/dashboard/invest" icon={<BarChart3 className="w-5 h-5" />} title="Projets" desc={`${projetsInvest.length} disponible(s)`} color="bg-emerald-50 text-emerald-900" />
            <DashLink href="/dashboard/invest/kyc" icon={<FileText className="w-5 h-5" />} title="KYC / dossier" desc="Pièces et validation" color="bg-slate-50 text-slate-800" />
            <DashLink href="/annonces" icon={<Home className="w-5 h-5" />} title="Catalogue immobilier" desc="Optionnel — hors investissement" color="bg-blue-50 text-blue-900" />
            <DashLink href="/dashboard/messages" icon={<MessageSquare className="w-5 h-5" />} title="Messages" desc="Support investissement" color="bg-sky-50 text-sky-900" />
          </div>
        </>
      )}

      {/* ========== ADMIN ========== */}
      {role === "SUPER_ADMIN" && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Stat label="Biens plateforme" value={allBiens.length} href="/dashboard/biens" />
          <Stat label="Visites" value={mesVisites.length} href="/dashboard/visites" />
          <Stat label="Propriétaires" value={proprietaires.length} href="/dashboard/utilisateurs" />
        </div>
      )}
    </div>
  );
}

function DashLink({
  href,
  icon,
  title,
  desc,
  color,
}: {
  href: string;
  icon: React.ReactNode;
  title: string;
  desc: string;
  color: string;
}) {
  return (
    <Link
      href={href}
      className={`flex items-start gap-3 rounded-2xl border border-slate-200/80 p-4 hover:shadow-md transition ${color}`}
    >
      <span className="mt-0.5">{icon}</span>
      <span className="min-w-0">
        <span className="block font-semibold text-sm">{title}</span>
        <span className="block text-xs opacity-80 mt-0.5">{desc}</span>
      </span>
    </Link>
  );
}

function Stat({ label, value, href }: { label: string; value: number; href: string }) {
  return (
    <Link href={href} className="rounded-2xl border border-slate-200 bg-white p-4 hover:shadow-md transition">
      <p className="text-xs text-slate-500">{label}</p>
      <p className="text-2xl font-bold text-slate-900 mt-1">{value}</p>
    </Link>
  );
}
