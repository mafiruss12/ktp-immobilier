import { cookies } from "next/headers";
import { isFirebaseAuthEnabled } from "@/lib/firebase/config";
import { firebaseLookupIdToken, firebaseRefreshIdToken } from "@/lib/firebase/auth-rest";
import {
  FB_EMAIL_COOKIE,
  FB_ID_COOKIE,
  FB_REFRESH_COOKIE,
  FB_UID_COOKIE,
} from "@/lib/firebase/session";
import { getDocument } from "@/lib/firebase/db";

export type PublicSession = {
  uid: string;
  email: string;
  displayName: string;
  role?: string;
} | null;

/**
 * Session pages publiques — ne déconnecte jamais en naviguant accueil/annonces.
 */
export async function getPublicSession(): Promise<PublicSession> {
  if (!isFirebaseAuthEnabled()) return null;

  try {
    const jar = await cookies();
    const idToken = jar.get(FB_ID_COOKIE)?.value;
    const refreshToken = jar.get(FB_REFRESH_COOKIE)?.value;
    let uid = (jar.get(FB_UID_COOKIE)?.value || "").trim();
    let email = (jar.get(FB_EMAIL_COOKIE)?.value || "").trim().toLowerCase();

    if (idToken) {
      try {
        const looked = await firebaseLookupIdToken(idToken);
        if (looked.uid) uid = looked.uid;
        if (looked.email) email = looked.email.toLowerCase();
      } catch {
        /* ignore */
      }
    }

    if ((!uid || !email) && refreshToken) {
      try {
        const refreshed = await firebaseRefreshIdToken(refreshToken);
        if (!("error" in refreshed) && refreshed.idToken) {
          const looked = await firebaseLookupIdToken(refreshed.idToken);
          if (looked.uid) uid = looked.uid;
          if (looked.email) email = looked.email.toLowerCase();
          if (refreshed.localId && !uid) uid = refreshed.localId;
        }
      } catch {
        /* ignore */
      }
    }

    // Cookies long-lived suffisent pour afficher l'état connecté
    if (!uid) return null;
    if (!email) {
      try {
        const profile = await getDocument("profiles", uid);
        if (profile?.email) email = String(profile.email).toLowerCase();
      } catch {
        /* */
      }
    }
    if (!email) email = "compte@ktp.local";

    let displayName = email.includes("@") ? email.split("@")[0] : "Compte";
    let role: string | undefined;
    try {
      const profile = await getDocument("profiles", uid);
      if (profile) {
        if (profile.full_name) {
          displayName = String(profile.full_name).split(" ")[0] || displayName;
        }
        if (profile.role) role = String(profile.role);
      }
    } catch {
      /* */
    }

    return { uid, email, displayName, role };
  } catch {
    return null;
  }
}
