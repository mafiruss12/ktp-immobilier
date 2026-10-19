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
  Search,
  Bell,
  ArrowRight,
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

  const [allBiens, allVisites, proprietaires] = await Promise.all([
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

  let mesBiens = allBiens;
  if (role === "PROPRIETAIRE" && uid) {
    mesBiens = allBiens.filter((b) =>
      userOwnsBien(b as Record<string, unknown>, uid, email)
    );
  } else if (role === "AGENT" && uid) {
    mesBiens = allBiens.filter(
      (b) =>
        String(b.agent_id || "") === uid ||
        userOwnsBien(b as Record<string, unknown>, uid, email)
    );
  }

  // Visites : uniquement celles du compte connecté (déjà filtrées pour CLIENT)
  const mesVisites = allVisites;

  const roleTitle: Record<string, string> = {
    SUPER_ADMIN: "Administration KTP",
    AGENT: "Espace agent",
    PROPRIETAIRE: "Espace propriétaire",
    INVESTISSEUR: "Espace investisseur",
    CLIENT: "Espace chercheur de logement",
  };

  return (
    <div>
      {welcome ? (
        <div className="mb-6 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
          Compte créé. Cet espace est <strong>le vôtre</strong> : visites, messages et profil.
          Les annonces du site public ne vous sont <strong>pas attribuées</strong>.
        </div>
      ) : null}

      <div className="mb-6">
        <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
          Bonjour, {displayName} 👋
        </h1>
        <p className="text-slate-500 text-sm mt-1">{roleTitle[role] || "Votre espace"}</p>
      </div>

      {/* CLIENT / INVESTISSEUR — parcours fonctionnel, SANS liste des biens des autres */}
      {(role === "CLIENT" || role === "INVESTISSEUR") && (
        <>
          <div className="rounded-2xl border border-blue-100 bg-gradient-to-br from-blue-50 to-white p-5 mb-6">
            <h2 className="font-semibold text-slate-900 mb-1">Que voulez-vous faire ?</h2>
            <p className="text-sm text-slate-500 mb-4">
              Votre compte ne contient que vos demandes et messages. Pour voir des maisons,
              ouvrez le catalogue public.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Link
                href="/annonces"
                className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-4 hover:border-blue-300 hover:shadow-md transition"
              >
                <span className="rounded-xl bg-blue-100 p-2.5 text-blue-700">
                  <Search className="w-5 h-5" />
                </span>
                <span className="flex-1 min-w-0">
                  <span className="block font-semibold text-slate-900">Catalogue public</span>
                  <span className="block text-xs text-slate-500">
                    Louer / acheter — annonces de toute la Côte d&apos;Ivoire
                  </span>
                </span>
                <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" />
              </Link>
              <Link
                href="/#assistant"
                className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-4 hover:border-violet-300 hover:shadow-md transition"
              >
                <span className="rounded-xl bg-violet-100 p-2.5 text-violet-700">
                  <Sparkles className="w-5 h-5" />
                </span>
                <span className="flex-1 min-w-0">
                  <span className="block font-semibold text-slate-900">Assistant IA</span>
                  <span className="block text-xs text-slate-500">
                    Décrivez votre besoin, recevez des pistes
                  </span>
                </span>
                <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" />
              </Link>
              <Link
                href="/dashboard/visites"
                className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-4 hover:border-purple-300 hover:shadow-md transition"
              >
                <span className="rounded-xl bg-purple-100 p-2.5 text-purple-700">
                  <Calendar className="w-5 h-5" />
                </span>
                <span className="flex-1 min-w-0">
                  <span className="block font-semibold text-slate-900">
                    Mes demandes de visite
                    <span className="ml-2 text-sm font-bold text-purple-700">
                      {mesVisites.length}
                    </span>
                  </span>
                  <span className="block text-xs text-slate-500">
                    {mesVisites.length === 0
                      ? "Aucune demande pour l’instant — créez-en depuis une annonce"
                      : "Suivi de vos demandes uniquement"}
                  </span>
                </span>
                <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" />
              </Link>
              <Link
                href="/dashboard/messages"
                className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-4 hover:border-sky-300 hover:shadow-md transition"
              >
                <span className="rounded-xl bg-sky-100 p-2.5 text-sky-700">
                  <MessageSquare className="w-5 h-5" />
                </span>
                <span className="flex-1 min-w-0">
                  <span className="block font-semibold text-slate-900">Chat</span>
                  <span className="block text-xs text-slate-500">
                    Écrire à un agent ou au support KTP
                  </span>
                </span>
                <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" />
              </Link>
              <Link
                href="/dashboard/notifications"
                className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-4 hover:border-amber-300 hover:shadow-md transition"
              >
                <span className="rounded-xl bg-amber-100 p-2.5 text-amber-700">
                  <Bell className="w-5 h-5" />
                </span>
                <span className="flex-1 min-w-0">
                  <span className="block font-semibold text-slate-900">Notifications</span>
                  <span className="block text-xs text-slate-500">Alertes liées à votre compte</span>
                </span>
                <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" />
              </Link>
              <Link
                href="/dashboard/parametres"
                className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-4 hover:border-slate-400 hover:shadow-md transition"
              >
                <span className="rounded-xl bg-slate-100 p-2.5 text-slate-700">
                  <Users className="w-5 h-5" />
                </span>
                <span className="flex-1 min-w-0">
                  <span className="block font-semibold text-slate-900">Mon profil</span>
                  <span className="block text-xs text-slate-500">
                    Nom, téléphone, mot de passe
                  </span>
                </span>
                <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" />
              </Link>
              {role === "INVESTISSEUR" ? (
                <Link
                  href="/invest"
                  className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-4 hover:border-emerald-300 hover:shadow-md transition sm:col-span-2"
                >
                  <span className="rounded-xl bg-emerald-100 p-2.5 text-emerald-700">
                    <TrendingUp className="w-5 h-5" />
                  </span>
                  <span className="flex-1 min-w-0">
                    <span className="block font-semibold text-slate-900">KTP Invest</span>
                    <span className="block text-xs text-slate-500">
                      Projets et suivi investisseur
                    </span>
                  </span>
                  <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" />
                </Link>
              ) : (
                <Link
                  href="/invest"
                  className="flex items-center gap-3 rounded-xl border border-dashed border-slate-200 bg-slate-50 p-4 hover:border-emerald-300 transition sm:col-span-2"
                >
                  <span className="rounded-xl bg-emerald-50 p-2.5 text-emerald-700">
                    <TrendingUp className="w-5 h-5" />
                  </span>
                  <span className="flex-1 min-w-0">
                    <span className="block font-semibold text-slate-900">Découvrir KTP Invest</span>
                    <span className="block text-xs text-slate-500">
                      Optionnel — pas lié à vos recherches de logement
                    </span>
                  </span>
                  <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" />
                </Link>
              )}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 text-sm text-slate-600">
            <p className="font-medium text-slate-900 mb-1">Important</p>
            <p>
              Les maisons listées sur le site (Anyama, Ebimpé, etc.) appartiennent à d’autres
              annonceurs. Un nouveau compte démarre <strong>sans bien</strong> et{" "}
              <strong>sans visite</strong> — jusqu’à ce que vous en demandiez une.
            </p>
            <Link
              href="/annonces"
              className="inline-flex mt-3 text-blue-600 font-semibold hover:underline"
            >
              Ouvrir le catalogue public →
            </Link>
          </div>
        </>
      )}

      {role === "PROPRIETAIRE" && (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mb-6">
            <Link
              href="/dashboard/biens/nouveau"
              className="rounded-2xl border border-blue-200 bg-blue-50 p-4 hover:shadow-md transition"
            >
              <PlusCircle className="w-5 h-5 text-blue-700 mb-2" />
              <p className="font-semibold text-slate-900 text-sm">Publier un bien</p>
            </Link>
            <Link
              href="/dashboard/biens"
              className="rounded-2xl border border-slate-200 bg-white p-4 hover:shadow-md transition"
            >
              <Building2 className="w-5 h-5 text-indigo-700 mb-2" />
              <p className="font-semibold text-slate-900 text-sm">Mes biens ({mesBiens.length})</p>
            </Link>
            <Link
              href="/dashboard/messages"
              className="rounded-2xl border border-slate-200 bg-white p-4 hover:shadow-md transition"
            >
              <MessageSquare className="w-5 h-5 text-sky-700 mb-2" />
              <p className="font-semibold text-slate-900 text-sm">Chat</p>
            </Link>
          </div>
          {mesBiens.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-6 text-center">
              <p className="text-slate-700 font-medium">Aucun bien sur votre compte</p>
              <p className="text-sm text-slate-500 mt-1">
                Seuls les biens que vous publiez apparaîtront ici.
              </p>
              <Link
                href="/dashboard/biens/nouveau"
                className="inline-flex mt-4 rounded-xl bg-blue-600 text-white px-4 py-2.5 text-sm font-semibold"
              >
                Publier mon premier bien
              </Link>
            </div>
          ) : (
            <ul className="rounded-2xl border border-slate-200 bg-white divide-y">
              {mesBiens.slice(0, 8).map((b) => (
                <li key={String(b.id)}>
                  <Link
                    href={`/dashboard/biens/${b.id}`}
                    className="flex justify-between gap-3 px-4 py-3 hover:bg-slate-50"
                  >
                    <span className="font-medium text-slate-900 truncate">
                      {String(b.titre || "Sans titre")}
                    </span>
                    <span className="text-xs text-slate-500 shrink-0">{String(b.status || "")}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </>
      )}

      {(role === "SUPER_ADMIN" || role === "AGENT") && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Link href="/dashboard/biens" className="rounded-2xl border bg-white p-5 shadow-sm">
            <Building2 className="w-6 h-6 text-blue-600 mb-2" />
            <p className="text-sm text-slate-500">Biens</p>
            <p className="text-2xl font-bold">{allBiens.length}</p>
          </Link>
          <Link href="/dashboard/visites" className="rounded-2xl border bg-white p-5 shadow-sm">
            <Calendar className="w-6 h-6 text-purple-600 mb-2" />
            <p className="text-sm text-slate-500">Visites</p>
            <p className="text-2xl font-bold">{mesVisites.length}</p>
          </Link>
          <Link href="/dashboard/utilisateurs" className="rounded-2xl border bg-white p-5 shadow-sm">
            <Users className="w-6 h-6 text-slate-600 mb-2" />
            <p className="text-sm text-slate-500">Propriétaires</p>
            <p className="text-2xl font-bold">{proprietaires.length}</p>
          </Link>
        </div>
      )}
    </div>
  );
}
