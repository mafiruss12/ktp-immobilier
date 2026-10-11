import { requireFirebaseRole, requireFirebaseUser } from "@/lib/firebase/require-user";

export async function requireRole(roles: string[]) {
  const r = await requireFirebaseRole(roles);
  if (r.error || !r.user) {
    return { ok: false as const, status: r.status, error: r.error || "Non authentifié", user: null };
  }
  return { ok: true as const, status: 200 as const, error: null, user: r.user };
}

export async function getSessionUser() {
  return requireFirebaseUser();
}
