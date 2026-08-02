"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import {
  LayoutDashboard, Home, Users, Calendar, MessageSquare,
  UserCog, Wallet, BarChart3, Settings, LogOut, Menu, X,
  Building2, FileText, MapPin
} from "lucide-react";
import { cn } from "@/lib/utils";

type UserInfo = {
  id: string;
  email: string;
  full_name: string;
  role: string;
  agent_code?: string | null;
};

const navByRole: Record<string, { href: string; label: string; icon: React.ElementType }[]> = {
  SUPER_ADMIN: [
    { href: "/dashboard", label: "Vue d'ensemble", icon: LayoutDashboard },
    { href: "/dashboard/biens", label: "Biens", icon: Building2 },
    { href: "/dashboard/annonces", label: "Annonces / Validation", icon: FileText },
    { href: "/dashboard/proprietaires", label: "Propriétaires", icon: Users },
    { href: "/dashboard/visites", label: "Visites", icon: Calendar },
    { href: "/dashboard/messages", label: "Messagerie", icon: MessageSquare },
    { href: "/dashboard/agents", label: "Agents", icon: UserCog },
    { href: "/dashboard/finances", label: "Finances", icon: Wallet },
    { href: "/dashboard/statistiques", label: "Statistiques", icon: BarChart3 },
    { href: "/dashboard/parametres", label: "Paramètres", icon: Settings },
  ],
  AGENT: [
    { href: "/dashboard", label: "Vue d'ensemble", icon: LayoutDashboard },
    { href: "/dashboard/biens", label: "Mes biens", icon: Building2 },
    { href: "/dashboard/proprietaires", label: "Mes propriétaires", icon: Users },
    { href: "/dashboard/visites", label: "Mes visites", icon: Calendar },
    { href: "/dashboard/messages", label: "Messagerie", icon: MessageSquare },
    { href: "/dashboard/parametres", label: "Paramètres", icon: Settings },
  ],
  CLIENT: [
    { href: "/dashboard", label: "Mon espace", icon: LayoutDashboard },
    { href: "/annonces", label: "Annonces", icon: Home },
    { href: "/dashboard/visites", label: "Mes demandes", icon: Calendar },
    { href: "/dashboard/messages", label: "Messages", icon: MessageSquare },
    { href: "/dashboard/parametres", label: "Profil", icon: Settings },
  ],
};

const roleLabels: Record<string, string> = {
  SUPER_ADMIN: "Super Admin",
  AGENT: "Agent KTP",
  CLIENT: "Client",
};

export function DashboardShell({
  user,
  children,
}: {
  user: UserInfo;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const nav = navByRole[user.role] || navByRole.CLIENT;

  async function logout() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/auth/login");
    router.refresh();
  }

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* Sidebar desktop */}
      <aside className="hidden lg:flex lg:w-64 flex-col bg-slate-900 text-white fixed inset-y-0 left-0 z-40">
        <div className="p-5 border-b border-white/10">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500 to-blue-700 flex items-center justify-center font-bold text-sm">
              KTP
            </div>
            <div>
              <p className="font-semibold text-sm">KTP Immobilier</p>
              <p className="text-xs text-slate-400">{roleLabels[user.role]}</p>
            </div>
          </div>
        </div>

        <nav className="flex-1 p-3 space-y-0.5 overflow-y-auto">
          {nav.map((item) => {
            const active = pathname === item.href || (item.href !== "/dashboard" && pathname.startsWith(item.href));
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition",
                  active
                    ? "bg-blue-600 text-white shadow-lg shadow-blue-600/30"
                    : "text-slate-300 hover:bg-white/10 hover:text-white"
                )}
              >
                <Icon className="w-5 h-5 shrink-0" />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-white/10">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-9 h-9 rounded-full bg-orange-500 flex items-center justify-center text-sm font-bold">
              {user.full_name.charAt(0).toUpperCase()}
            </div>
            <div className="min-w-0">
              <p className="text-sm font-medium truncate">{user.full_name}</p>
              <p className="text-xs text-slate-400 truncate">{user.agent_code || user.email}</p>
            </div>
          </div>
          <button
            onClick={logout}
            className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-sm text-slate-300 hover:bg-red-500/20 hover:text-red-300 transition"
          >
            <LogOut className="w-4 h-4" />
            Déconnexion
          </button>
        </div>
      </aside>

      {/* Mobile header */}
      <div className="lg:hidden fixed top-0 inset-x-0 z-50 bg-slate-900 text-white px-4 h-14 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center font-bold text-xs">KTP</div>
          <span className="font-semibold text-sm">KTP Immobilier</span>
        </div>
        <button onClick={() => setOpen(!open)} className="p-2">
          {open ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Mobile sidebar */}
      {open && (
        <div className="lg:hidden fixed inset-0 z-40 bg-black/50" onClick={() => setOpen(false)}>
          <aside
            className="absolute left-0 top-0 bottom-0 w-72 bg-slate-900 text-white p-4 pt-16 overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <nav className="space-y-0.5">
              {nav.map((item) => {
                const active = pathname === item.href || (item.href !== "/dashboard" && pathname.startsWith(item.href));
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setOpen(false)}
                    className={cn(
                      "flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition",
                      active ? "bg-blue-600 text-white" : "text-slate-300 hover:bg-white/10"
                    )}
                  >
                    <Icon className="w-5 h-5" />
                    {item.label}
                  </Link>
                );
              })}
            </nav>
            <button onClick={logout} className="mt-6 w-full flex items-center gap-2 px-3 py-2 rounded-xl text-sm text-red-300 hover:bg-red-500/20">
              <LogOut className="w-4 h-4" /> Déconnexion
            </button>
          </aside>
        </div>
      )}

      {/* Main content */}
      <main className="flex-1 lg:ml-64 min-h-screen pt-14 lg:pt-0">
        <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto">{children}</div>
      </main>
    </div>
  );
}
