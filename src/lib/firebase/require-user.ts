import { cookies } from "next/headers";
import {
  FB_EMAIL_COOKIE,
  FB_ID_COOKIE,
  FB_REFRESH_COOKIE,
  FB_UID_COOKIE,
  getAdminEmails,
} from "./session";
import { firebaseLookupIdToken, firebaseRefreshIdToken } from "./auth-rest";
import { ensureProfile, getProfile } from "./db";

export async function requireFirebaseUser() {
  const jar = await cookies();
  let idToken = jar.get(FB_ID_COOKIE)?.value;
  const refreshToken = jar.get(FB_REFRESH_COOKIE)?.value;
  let uid = jar.get(FB_UID_COOKIE)?.value || "";
  let email = (jar.get(FB_EMAIL_COOKIE)?.value || "").toLowerCase();

  if (idToken) {
    const looked = await firebaseLookupIdToken(idToken);
    if (looked.uid) uid = looked.uid;
    if (looked.email) email = looked.email.toLowerCase();
  }

  if ((!uid || !email) && refreshToken) {
    const refreshed = await firebaseRefreshIdToken(refreshToken);
    if (!("error" in refreshed) && refreshed.idToken) {
      idToken = refreshed.idToken;
      const looked = await firebaseLookupIdToken(refreshed.idToken);
      if (looked.uid) uid = looked.uid;
      if (looked.email) email = looked.email.toLowerCase();
      if (refreshed.localId && !uid) uid = refreshed.localId;
    }
  }

  if (!uid || !email) return null;

  const profile = await ensureProfile(uid, email);
  const role = String(
    profile?.role || (getAdminEmails().includes(email) ? "SUPER_ADMIN" : "CLIENT")
  );
  return { uid, email, role, profile };
}

export async function requireFirebaseRole(roles: string[]) {
  const user = await requireFirebaseUser();
  if (!user) return { error: "Non authentifié" as const, status: 401 as const, user: null };
  if (!roles.includes(user.role) && user.role !== "SUPER_ADMIN") {
    return { error: "Accès refusé" as const, status: 403 as const, user };
  }
  return { error: null, status: 200 as const, user };
}
