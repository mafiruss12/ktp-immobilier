"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState, useEffect, useRef } from "react";
import {
  LayoutDashboard, Home, Users, Calendar, MessageSquare,
  UserCog, Wallet, BarChart3, Settings, LogOut, Menu, X,
  Building2, FileText, MoreVertical, User, Sparkles, Bell, MapPin, MessageCircle, History, Share2, TrendingUp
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
    { href: "/dashboard/invest", label: "KTP Invest", icon: TrendingUp },
    { href: "/dashboard/invest/kyc", label: "KYC Invest", icon: FileText },
    { href: "/dashboard/missions", label: "Missions terrain", icon: MapPin },
    { href: "/dashboard/annonces", label: "Annonces / Validation", icon: FileText },
    { href: "/dashboard/proprietaires", label: "Propriétaires", icon: Users },
    { href: "/dashboard/visites", label: "Visites", icon: Calendar },
    { href: "/dashboard/messages", label: "Chat", icon: MessageSquare },
    { href: "/dashboard/agents", label: "Agents", icon: UserCog },
    { href: "/dashboard/utilisateurs", label: "Utilisateurs", icon: Users },
    { href: "/dashboard/carte", label: "Carte & Tournées", icon: MapPin },
    { href: "/dashboard/ia", label: "Assistant IA", icon: Sparkles },
    { href: "/dashboard/templates", label: "Templates WhatsApp", icon: MessageCircle },
    { href: "/dashboard/notifications", label: "Notifications", icon: Bell },
    { href: "/dashboard/finances", label: "Finances", icon: Wallet },
    { href: "/dashboard/statistiques", label: "Statistiques", icon: BarChart3 },
    { href: "/dashboard/activite", label: "Historique", icon: History },
    { href: "/dashboard/reseaux-sociaux", label: "Réseaux sociaux", icon: Share2 },
    { href: "/dashboard/parametres", label: "Paramètres", icon: Settings },
  ],
  AGENT: [
    { href: "/dashboard", label: "Vue d'ensemble", icon: LayoutDashboard },
    { href: "/dashboard/biens", label: "Mes biens", icon: Building2 },
    { href: "/dashboard/proprietaires", label: "Mes propriétaires", icon: Users },
    { href: "/dashboard/visites", label: "Mes visites", icon: Calendar },
    { href: "/dashboard/carte", label: "Carte & Tournées", icon: MapPin },
    { href: "/dashboard/templates", label: "Templates WhatsApp", icon: MessageCircle },
    { href: "/dashboard/messages", label: "Chat", icon: MessageSquare },
    { href: "/dashboard/notifications", label: "Notifications", icon: Bell },
    { href: "/dashboard/parametres", label: "Paramètres", icon: Settings },
  ],
  PROPRIETAIRE: [
    { href: "/dashboard", label: "Mon espace", icon: LayoutDashboard },
    { href: "/dashboard/biens", label: "Mes biens", icon: Building2 },
    { href: "/dashboard/biens/nouveau", label: "Publier un bien", icon: FileText },
    { href: "/dashboard/visites", label: "Demandes de visite", icon: Calendar },
    { href: "/dashboard/messages", label: "Chat", icon: MessageSquare },
    { href: "/dashboard/notifications", label: "Notifications", icon: Bell },
    { href: "/annonces", label: "Voir le site public", icon: Home },
    { href: "/dashboard/parametres", label: "Profil", icon: Settings },
  ],
  INVESTISSEUR: [
    { href: "/dashboard", label: "Mon espace", icon: LayoutDashboard },
    { href: "/invest", label: "Projets KTP Invest", icon: TrendingUp },
    { href: "/dashboard/investisseur", label: "Mon portefeuille", icon: Wallet },
    { href: "/dashboard/invest/kyc", label: "KYC", icon: FileText },
    { href: "/dashboard/messages", label: "Chat", icon: MessageSquare },
    { href: "/dashboard/notifications", label: "Notifications", icon: Bell },
    { href: "/annonces", label: "Annonces", icon: Home },
    { href: "/dashboard/parametres", label: "Profil", icon: Settings },
  ],
  CLIENT: [
    { href: "/dashboard", label: "Mon espace", icon: LayoutDashboard },
    { href: "/annonces", label: "Parcourir les annonces", icon: Home },
    { href: "/", label: "IA — Je cherche", icon: Sparkles },
    { href: "/dashboard/visites", label: "Mes demandes de visite", icon: Calendar },
    { href: "/dashboard/messages", label: "Chat", icon: MessageSquare },
    { href: "/invest", label: "KTP Invest", icon: TrendingUp },
    { href: "/dashboard/notifications", label: "Notifications", icon: Bell },
    { href: "/dashboard/parametres", label: "Profil", icon: Settings },
  ],
};

const roleLabels: Record<string, string> = {
  SUPER_ADMIN: "Super Admin",
  AGENT: "Agent KTP",
  PROPRIETAIRE: "Propriétaire",
  INVESTISSEUR: "Investisseur",
  CLIENT: "Chercheur",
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
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const nav = navByRole[user.role] || navByRole.CLIENT;

  // Close dropdown on outside click
  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  // Close mobile sidebar on route change
  useEffect(() => {
    setOpen(false);
    setMenuOpen(false);
  }, [pathname]);

  // Déconnexion automatique après 15 min d'inactivité
  useEffect(() => {
    const IDLE_MS = 15 * 60 * 1000;
    let timer: ReturnType<typeof setTimeout> | null = null;
    const reset = () => {
      if (timer) clearTimeout(timer);
      timer = setTimeout(async () => {
        await fetch("/api/auth/logout", { method: "POST" });
        try {
          alert("Session expirée pour inactivité (15 min). Reconnectez-vous.");
        } catch { /* */ }
        router.replace("/auth/login");
      }, IDLE_MS);
    };
    const events: (keyof WindowEventMap)[] = [
      "mousedown", "mousemove", "keydown", "touchstart", "scroll", "click",
    ];
    events.forEach((e) => window.addEventListener(e, reset, { passive: true }));
    reset();
    return () => {
      if (timer) clearTimeout(timer);
      events.forEach((e) => window.removeEventListener(e, reset));
    };
  }, [router]);


  // Notifications navigateur pour nouveaux messages / alertes
  useEffect(() => {
    if (typeof window === "undefined" || !("Notification" in window)) return;
    if (Notification.permission === "default") {
      Notification.requestPermission().catch(() => {});
    }

    /* notifications realtime désactivé (migration Firebase) */
  }, []);

  async function logout() {
    setMenuOpen(false);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } catch { /* ignore */ }
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } catch { /* réseau / API down */ }
    router.push("/auth/login");
    router.refresh();
  }

  const UserDropdown = ({ className }: { className?: string }) => (
    <div className={cn("relative", className)} ref={menuRef}>
      <button
        type="button"
        onClick={() => setMenuOpen((v) => !v)}
        className="flex items-center gap-2 p-2 rounded-xl hover:bg-white/10 transition"
        aria-label="Menu utilisateur"
      >
        <div className="w-8 h-8 rounded-full bg-orange-500 flex items-center justify-center text-sm font-bold text-white">
          {user.full_name.charAt(0).toUpperCase()}
        </div>
        <MoreVertical className="w-5 h-5 text-white/80" />
      </button>

      {menuOpen && (
        <div className="absolute right-0 top-full mt-2 w-56 bg-white rounded-xl shadow-xl border border-slate-200 py-2 z-[100] animate-in fade-in slide-in-from-top-2">
          <div className="px-4 py-2 border-b border-slate-100">
            <p className="text-sm font-semibold text-slate-900 truncate">{user.full_name}</p>
            <p className="text-xs text-slate-500 truncate">{user.agent_code || user.email}</p>
            <p className="text-xs text-blue-600 mt-0.5">{roleLabels[user.role]}</p>
          </div>
          <Link
            href="/dashboard"
            onClick={() => setMenuOpen(false)}
            className="flex items-center gap-3 px-4 py-2.5 text-sm text-slate-700 hover:bg-slate-50 transition"
          >
            <LayoutDashboard className="w-4 h-4" />
            Menu principal
          </Link>
          <Link
            href="/dashboard/parametres"
            onClick={() => setMenuOpen(false)}
            className="flex items-center gap-3 px-4 py-2.5 text-sm text-slate-700 hover:bg-slate-50 transition"
          >
            <User className="w-4 h-4" />
            Mon profil
          </Link>
          <Link
            href="/"
            onClick={() => setMenuOpen(false)}
            className="flex items-center gap-3 px-4 py-2.5 text-sm text-slate-700 hover:bg-slate-50 transition"
          >
            <Home className="w-4 h-4" />
            Site public (reste connecté)
          </Link>
          <div className="border-t border-slate-100 mt-1 pt-1">
            <button
              type="button"
              onClick={logout}
              className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-red-600 hover:bg-red-50 transition"
            >
              <LogOut className="w-4 h-4" />
              Déconnexion
            </button>
          </div>
        </div>
      )}
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* Sidebar desktop */}
      <aside className="hidden lg:flex lg:w-64 flex-col bg-slate-900 text-white fixed inset-y-0 left-0 z-40">
        <div className="p-5 border-b border-white/10">
          <Link href="/dashboard" className="flex items-center gap-3 hover:opacity-90 transition">
            <img src="/brand/logo.svg" alt="KTP" className="w-10 h-10 rounded-xl shadow" />
            <div>
              <p className="font-semibold text-sm">KTP Immobilier</p>
              <p className="text-xs text-slate-400">{roleLabels[user.role]}</p>
            </div>
          </Link>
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
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium truncate">{user.full_name}</p>
              <p className="text-xs text-slate-400 truncate">{user.agent_code || user.email}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={logout}
            className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-sm text-slate-300 hover:bg-red-500/20 hover:text-red-300 transition"
          >
            <LogOut className="w-4 h-4" />
            Déconnexion
          </button>
        </div>
      </aside>

      {/* Top header (mobile + desktop top bar with 3-dots) */}
      <div className="fixed top-0 inset-x-0 lg:left-64 z-50 bg-slate-900 text-white px-4 h-14 flex items-center justify-between border-b border-white/10">
        <div className="flex items-center gap-2">
          {/* Hamburger mobile */}
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            className="lg:hidden p-2 -ml-2 rounded-lg hover:bg-white/10 transition"
            aria-label="Ouvrir le menu"
          >
            {open ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>

          {/* Logo → menu principal */}
          <Link href="/dashboard" className="flex items-center gap-2 hover:opacity-90 transition">
            <img src="/brand/logo.svg" alt="KTP" className="w-8 h-8 rounded-lg" />
            <span className="font-semibold text-sm hidden sm:inline">KTP Immobilier</span>
          </Link>
        </div>

        {/* 3-points menu utilisateur */}
        <UserDropdown />
      </div>

      {/* Mobile sidebar overlay */}
      {open && (
        <div
          className="lg:hidden fixed inset-0 z-[60] bg-black/50"
          onClick={() => setOpen(false)}
        >
          <aside
            className="absolute left-0 top-0 bottom-0 w-72 bg-slate-900 text-white p-4 pt-16 overflow-y-auto shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 px-1">
              <p className="text-xs text-slate-400 uppercase tracking-wide">Navigation</p>
            </div>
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
            <button
              type="button"
              onClick={logout}
              className="mt-6 w-full flex items-center gap-2 px-3 py-2 rounded-xl text-sm text-red-300 hover:bg-red-500/20"
            >
              <LogOut className="w-4 h-4" /> Déconnexion
            </button>
          </aside>
        </div>
      )}

      {/* Main content */}
      <main className="flex-1 lg:ml-64 min-h-screen pt-14">
        <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto">{children}</div>
      </main>
    </div>
  );
}
