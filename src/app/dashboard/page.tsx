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

export default async function DashboardPage({
  searchParams,
}: {
  searchParams?: Promise<{ welcome?: string }> | { welcome?: string };
}) {
  const sp = searchParams && typeof (searchParams as Promise<unknown>).then === "function"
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

  await seedDemoIfEmpty();

  const [biens, visites, proprietaires] = await Promise.all([
    listBiens(
      role === "PROPRIETAIRE" || role === "AGENT"
        ? { agentId: role === "AGENT" ? uid : undefined }
        : undefined
    ),
    listVisites(
      role === "CLIENT" || role === "INVESTISSEUR"
        ? { clientId: uid }
        : role === "AGENT"
          ? { agentId: uid }
          : role === "PROPRIETAIRE"
            ? undefined
            : undefined
    ),
    role === "SUPER_ADMIN" || role === "AGENT" ? listProprietaires() : Promise.resolve([]),
  ]);

  // Propriétaire : biens liés par owner email / created_by si dispo
  let mesBiens = biens;
  if (role === "PROPRIETAIRE" && uid) {
    mesBiens = biens.filter(
      (b) =>
        b.owner_user_id === uid ||
        b.created_by === uid ||
        b.proprietaire_id === uid ||
        (email && String(b.owner_email || "").toLowerCase() === email)
    );
  }

  const stats = {
    biens: role === "PROPRIETAIRE" ? mesBiens.length : biens.length,
    enAttente: (role === "PROPRIETAIRE" ? mesBiens : biens).filter(
      (b) => b.status === "EN_ATTENTE"
    ).length,
    publies: (role === "PROPRIETAIRE" ? mesBiens : biens).filter(
      (b) => b.status === "PUBLIE"
    ).length,
    visites: visites.length,
    proprietaires: proprietaires.length,
  };

  type Card = {
    label: string;
    value: string | number;
    icon: typeof Building2;
    href: string;
    color: string;
  };

  const cards: Card[] =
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
        : role === "PROPRIETAIRE"
          ? [
              { label: "Mes biens", value: stats.biens, icon: Building2, href: "/dashboard/biens", color: "bg-blue-500" },
              { label: "Publiés", value: stats.publies, icon: TrendingUp, href: "/dashboard/biens", color: "bg-emerald-500" },
              { label: "En attente", value: stats.enAttente, icon: FileText, href: "/dashboard/annonces", color: "bg-orange-500" },
              { label: "Demandes de visite", value: stats.visites, icon: Calendar, href: "/dashboard/visites", color: "bg-violet-500" },
            ]
          : role === "INVESTISSEUR"
            ? [
                { label: "Projets Invest", value: "→", icon: TrendingUp, href: "/invest", color: "bg-emerald-500" },
                { label: "Mon espace invest.", value: "→", icon: Wallet, href: "/dashboard/investisseur", color: "bg-blue-500" },
                { label: "KYC", value: "→", icon: FileText, href: "/dashboard/invest/kyc", color: "bg-amber-500" },
              ]
            : [
                { label: "Annonces à parcourir", value: "→", icon: Home, href: "/annonces", color: "bg-blue-500" },
                { label: "Mes demandes de visite", value: stats.visites, icon: Calendar, href: "/dashboard/visites", color: "bg-violet-500" },
                { label: "Messages", value: "→", icon: MessageSquare, href: "/dashboard/messages", color: "bg-cyan-500" },
                { label: "Assistant IA", value: "→", icon: Sparkles, href: "/", color: "bg-amber-500" },
              ];

  const quickActions =
    role === "PROPRIETAIRE"
      ? [
          { href: "/dashboard/biens/nouveau", label: "Publier un bien", icon: PlusCircle },
          { href: "/dashboard/biens", label: "Gérer mes annonces", icon: Building2 },
          { href: "/dashboard/visites", label: "Voir les demandes", icon: Calendar },
          { href: "/dashboard/messages", label: "Ouvrir le chat", icon: MessageSquare },
        ]
      : role === "INVESTISSEUR"
        ? [
            { href: "/invest", label: "Voir les projets", icon: TrendingUp },
            { href: "/dashboard/investisseur", label: "Mon portefeuille", icon: Wallet },
            { href: "/dashboard/invest/kyc", label: "Compléter le KYC", icon: FileText },
          ]
        : role === "CLIENT"
          ? [
              { href: "/annonces", label: "Chercher une maison", icon: Home },
              { href: "/", label: "Parler à l’IA", icon: Sparkles },
              { href: "/dashboard/visites", label: "Mes visites", icon: Calendar },
              { href: "/dashboard/messages", label: "Messages", icon: MessageSquare },
            ]
          : [];

  const roleTitle =
    role === "SUPER_ADMIN"
      ? "Tableau de bord administrateur"
      : role === "AGENT"
        ? `Espace agent ${profile?.agent_code || ""}`
        : role === "PROPRIETAIRE"
          ? "Espace propriétaire — publiez et suivez vos biens"
          : role === "INVESTISSEUR"
            ? "Espace investisseur — projets KTP Invest"
            : "Espace chercheur — trouvez et visitez";

  return (
    <div>
      {welcome ? (
        <div className="mb-6 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
          Bienvenue sur KTP Immobilier. Votre espace{" "}
          <strong>
            {role === "PROPRIETAIRE"
              ? "propriétaire"
              : role === "INVESTISSEUR"
                ? "investisseur"
                : role === "CLIENT"
                  ? "chercheur"
                  : role}
          </strong>{" "}
          est prêt. Utilisez les raccourcis ci-dessous pour commencer.
        </div>
      ) : null}

      <div className="mb-8">
        <h1 className="text-2xl font-bold text-slate-900">
          Bonjour, {String(profile?.full_name || "Utilisateur").split(" ")[0]} 👋
        </h1>
        <p className="text-slate-500 mt-1">{roleTitle}</p>
      </div>

      {quickActions.length > 0 ? (
        <div className="mb-8">
          <h2 className="text-sm font-semibold text-slate-700 mb-3">Actions rapides</h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {quickActions.map((a) => (
              <Link
                key={a.href + a.label}
                href={a.href}
                className="rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm font-medium text-slate-800 hover:border-blue-400 hover:shadow-sm transition flex flex-col items-center gap-2 text-center"
              >
                <a.icon className="w-5 h-5 text-blue-600" />
                {a.label}
              </Link>
            ))}
          </div>
        </div>
      ) : null}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {cards.map((c) => (
          <Link
            key={c.href + c.label}
            href={c.href}
            className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm hover:shadow-md transition"
          >
            <div className="flex items-center gap-3">
              <div
                className={`w-11 h-11 rounded-xl ${c.color} text-white flex items-center justify-center`}
              >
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


      {(role === "CLIENT" || role === "INVESTISSEUR") ? (
        <div className="mt-8 rounded-2xl border border-slate-200 bg-white p-5">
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
            {biens
              .filter((b) => String(b.status) === "PUBLIE")
              .slice(0, 6)
              .map((b) => (
                <li key={String(b.id)}>
                  <Link
                    href={`/annonces/${b.id}`}
                    className="flex items-center justify-between gap-3 py-3 hover:bg-slate-50 rounded-lg px-1"
                  >
                    <div className="min-w-0">
                      <p className="font-medium text-slate-900 truncate">{String(b.titre || "Annonce")}</p>
                      <p className="text-xs text-slate-500 truncate">
                        {[b.ville, b.quartier, b.adresse].filter(Boolean).join(" · ") || "Côte d'Ivoire"}
                        {" · "}
                        PUBLIÉ
                      </p>
                    </div>
                    <p className="text-sm font-semibold text-blue-600 shrink-0">
                      {Number(b.prix || 0).toLocaleString("fr-FR")} FCFA
                    </p>
                  </Link>
                </li>
              ))}
          </ul>
          {biens.filter((b) => String(b.status) === "PUBLIE").length === 0 ? (
            <p className="text-sm text-slate-400 text-center py-4">Aucune annonce publique pour le moment.</p>
          ) : null}
        </div>
      ) : null}

      {role === "CLIENT" && stats.visites === 0 ? (
        <div className="mt-8 rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-6 text-center">
          <p className="text-slate-700 font-medium">Aucune demande de visite pour l’instant</p>
          <p className="text-sm text-slate-500 mt-1">
            Parcourez les annonces et demandez une visite en un clic.
          </p>
          <Link
            href="/annonces"
            className="inline-flex mt-4 rounded-xl bg-blue-600 text-white px-4 py-2.5 text-sm font-semibold"
          >
            Voir les annonces
          </Link>
        </div>
      ) : null}

      {role === "PROPRIETAIRE" && stats.biens === 0 ? (
        <div className="mt-8 rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-6 text-center">
          <p className="text-slate-700 font-medium">Vous n’avez pas encore publié de bien</p>
          <p className="text-sm text-slate-500 mt-1">
            Ajoutez photos, description et localisation — l’IA peut vous aider.
          </p>
          <Link
            href="/dashboard/biens/nouveau"
            className="inline-flex mt-4 rounded-xl bg-blue-600 text-white px-4 py-2.5 text-sm font-semibold"
          >
            Publier mon premier bien
          </Link>
        </div>
      ) : null}

      <div className="mt-8 rounded-2xl border border-slate-200 bg-white p-5">
        <h2 className="font-semibold text-slate-900 mb-2">Besoin d’aide ?</h2>
        <p className="text-sm text-slate-500">
          Complétez votre profil dans Paramètres, ou contactez un agent via le chat.
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          <Link href="/dashboard/parametres" className="text-sm text-blue-600 font-medium">
            Mon profil →
          </Link>
          <Link href="/dashboard/messages" className="text-sm text-blue-600 font-medium">
            Chat →
          </Link>
        </div>
      </div>
    </div>
  );
}
