import { createClient } from "@/lib/supabase/server";
import { formatPrice } from "@/lib/utils";
import Link from "next/link";
import { Building2, Calendar, Users, FileText, MessageSquare, TrendingUp } from "lucide-react";

export default async function DashboardPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const { data: profile } = await supabase.from("profiles").select("*").eq("id", user!.id).single();
  const role = profile?.role || "CLIENT";

  // Stats
  let stats = { biens: 0, enAttente: 0, visites: 0, proprietaires: 0, publies: 0 };

  if (role === "SUPER_ADMIN") {
    const [b, e, v, p, pub] = await Promise.all([
      supabase.from("biens").select("id", { count: "exact", head: true }),
      supabase.from("biens").select("id", { count: "exact", head: true }).eq("status", "EN_ATTENTE"),
      supabase.from("visites").select("id", { count: "exact", head: true }).in("status", ["DEMANDE", "ASSIGNEE"]),
      supabase.from("proprietaires").select("id", { count: "exact", head: true }),
      supabase.from("biens").select("id", { count: "exact", head: true }).eq("status", "PUBLIE"),
    ]);
    stats = {
      biens: b.count || 0,
      enAttente: e.count || 0,
      visites: v.count || 0,
      proprietaires: p.count || 0,
      publies: pub.count || 0,
    };
  } else if (role === "AGENT") {
    const [b, v, p] = await Promise.all([
      supabase.from("biens").select("id", { count: "exact", head: true }).eq("agent_id", user!.id),
      supabase.from("visites").select("id", { count: "exact", head: true }).eq("agent_id", user!.id),
      supabase.from("proprietaires").select("id", { count: "exact", head: true }).eq("assigned_agent_id", user!.id),
    ]);
    stats = { biens: b.count || 0, enAttente: 0, visites: v.count || 0, proprietaires: p.count || 0, publies: 0 };
  } else {
    const [v] = await Promise.all([
      supabase.from("visites").select("id", { count: "exact", head: true }).eq("client_id", user!.id),
    ]);
    stats = { biens: 0, enAttente: 0, visites: v.count || 0, proprietaires: 0, publies: 0 };
  }

  const cards = role === "SUPER_ADMIN" ? [
    { label: "Total biens", value: stats.biens, icon: Building2, href: "/dashboard/biens", color: "bg-blue-500" },
    { label: "En attente validation", value: stats.enAttente, icon: FileText, href: "/dashboard/annonces", color: "bg-orange-500" },
    { label: "Biens publiés", value: stats.publies, icon: TrendingUp, href: "/dashboard/biens", color: "bg-emerald-500" },
    { label: "Visites en cours", value: stats.visites, icon: Calendar, href: "/dashboard/visites", color: "bg-violet-500" },
    { label: "Propriétaires", value: stats.proprietaires, icon: Users, href: "/dashboard/proprietaires", color: "bg-cyan-500" },
  ] : role === "AGENT" ? [
    { label: "Mes biens", value: stats.biens, icon: Building2, href: "/dashboard/biens", color: "bg-blue-500" },
    { label: "Mes visites", value: stats.visites, icon: Calendar, href: "/dashboard/visites", color: "bg-violet-500" },
    { label: "Mes propriétaires", value: stats.proprietaires, icon: Users, href: "/dashboard/proprietaires", color: "bg-cyan-500" },
  ] : [
    { label: "Mes demandes de visite", value: stats.visites, icon: Calendar, href: "/dashboard/visites", color: "bg-violet-500" },
  ];

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-slate-900">
          Bonjour, {profile?.full_name?.split(" ")[0] || "Utilisateur"} 👋
        </h1>
        <p className="text-slate-500 mt-1">
          {role === "SUPER_ADMIN" && "Tableau de bord administrateur — KTP-ADMIN-001"}
          {role === "AGENT" && `Espace agent ${profile?.agent_code || ""}`}
          {role === "CLIENT" && "Votre espace client"}
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4 mb-8">
        {cards.map((c) => {
          const Icon = c.icon;
          return (
            <Link key={c.label} href={c.href}
              className="bg-white rounded-2xl border border-slate-200 p-5 hover:shadow-md transition group">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm text-slate-500">{c.label}</p>
                  <p className="text-3xl font-bold text-slate-900 mt-1">{c.value}</p>
                </div>
                <div className={`${c.color} w-10 h-10 rounded-xl flex items-center justify-center text-white group-hover:scale-110 transition`}>
                  <Icon className="w-5 h-5" />
                </div>
              </div>
            </Link>
          );
        })}
      </div>

      {/* Quick actions */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6">
        <h2 className="font-semibold text-slate-900 mb-4">Actions rapides</h2>
        <div className="flex flex-wrap gap-3">
          {role === "SUPER_ADMIN" && (
            <>
              <Link href="/dashboard/annonces" className="px-4 py-2 rounded-xl bg-orange-500 text-white text-sm font-medium hover:bg-orange-600 transition">
                Valider les annonces
              </Link>
              <Link href="/dashboard/visites" className="px-4 py-2 rounded-xl bg-violet-500 text-white text-sm font-medium hover:bg-violet-600 transition">
                Attribuer des visites
              </Link>
              <Link href="/dashboard/agents" className="px-4 py-2 rounded-xl bg-blue-600 text-white text-sm font-medium hover:bg-blue-700 transition">
                Gérer les agents
              </Link>
            </>
          )}
          {role === "AGENT" && (
            <>
              <Link href="/dashboard/biens?new=1" className="px-4 py-2 rounded-xl bg-blue-600 text-white text-sm font-medium hover:bg-blue-700 transition">
                Ajouter un bien
              </Link>
              <Link href="/dashboard/proprietaires?new=1" className="px-4 py-2 rounded-xl bg-cyan-600 text-white text-sm font-medium hover:bg-cyan-700 transition">
                Nouveau propriétaire
              </Link>
            </>
          )}
          {role === "CLIENT" && (
            <Link href="/annonces" className="px-4 py-2 rounded-xl bg-orange-500 text-white text-sm font-medium hover:bg-orange-600 transition">
              Voir les annonces
            </Link>
          )}
          <Link href="/dashboard/messages" className="px-4 py-2 rounded-xl border border-slate-200 text-slate-700 text-sm font-medium hover:bg-slate-50 transition flex items-center gap-2">
            <MessageSquare className="w-4 h-4" /> Messages
          </Link>
        </div>
      </div>
    </div>
  );
}
