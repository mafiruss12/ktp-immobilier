import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";

export type AppRole = "SUPER_ADMIN" | "AGENT" | "CLIENT";

/** Toujours vérifier le rôle côté serveur (DB), jamais depuis le seul client. */
export async function requireUser() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/auth/login");
  return { supabase, user };
}

export async function requireRole(allowed: AppRole[]) {
  const { supabase, user } = await requireUser();

  // Email vérifié obligatoire
  const verified =
    Boolean(user.email_confirmed_at) ||
    Boolean(user.app_metadata?.email_verified) ||
    Boolean(user.user_metadata?.email_verified);
  // OAuth Google = considéré vérifié
  const isOAuth = Boolean(user.app_metadata?.provider && user.app_metadata.provider !== "email");
  if (!verified && !isOAuth) {
    redirect("/auth/login?error=email_not_verified");
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("role, is_active")
    .eq("id", user.id)
    .maybeSingle();

  if (!profile || profile.is_active === false) {
    redirect("/auth/login?error=account_disabled");
  }

  const role = (profile.role || "CLIENT") as AppRole;
  if (!allowed.includes(role)) {
    redirect("/dashboard?error=forbidden");
  }

  return { supabase, user, role, profile };
}

export async function assertApiRole(allowed: AppRole[]) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false as const, status: 401, error: "Non authentifié" };

  const verified =
    Boolean(user.email_confirmed_at) ||
    Boolean(user.app_metadata?.provider && user.app_metadata.provider !== "email");
  if (!verified) {
    return { ok: false as const, status: 403, error: "Email non vérifié" };
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("role, is_active")
    .eq("id", user.id)
    .maybeSingle();

  if (!profile || profile.is_active === false) {
    return { ok: false as const, status: 403, error: "Compte désactivé" };
  }

  if (!allowed.includes(profile.role as AppRole)) {
    return { ok: false as const, status: 403, error: "Droits insuffisants (contrôle serveur)" };
  }

  return { ok: true as const, user, profile, supabase };
}
