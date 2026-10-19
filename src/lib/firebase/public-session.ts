import { cookies } from "next/headers";
import { isFirebaseAuthEnabled } from "@/lib/firebase/config";
import { firebaseLookupIdToken } from "@/lib/firebase/auth-rest";
import {
  FB_EMAIL_COOKIE,
  FB_ID_COOKIE,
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
 * Session pour pages publiques. Ne redirige jamais.
 * Accepte uid+email cookies même si le lookup idToken échoue (réseau / token expiré court).
 */
export async function getPublicSession(): Promise<PublicSession> {
  if (!isFirebaseAuthEnabled()) return null;

  try {
    const jar = await cookies();
    const idToken = jar.get(FB_ID_COOKIE)?.value;
    let uid = (jar.get(FB_UID_COOKIE)?.value || "").trim();
    let email = (jar.get(FB_EMAIL_COOKIE)?.value || "").trim().toLowerCase();

    if (idToken) {
      try {
        const looked = await firebaseLookupIdToken(idToken);
        if (looked.uid) uid = looked.uid;
        if (looked.email) email = looked.email.toLowerCase();
      } catch {
        /* garder cookies uid/email */
      }
    }

    if (!uid && !email) return null;
    // au minimum un des deux
    if (!uid && email) {
      // session partielle — encore utile pour le header
    }
    if (!email && uid) {
      email = "";
    }
    if (!uid) return null;

    let displayName = email ? email.split("@")[0] : "Compte";
    let role: string | undefined;
    try {
      const profile = await getDocument("profiles", uid);
      if (profile) {
        if (profile.full_name) displayName = String(profile.full_name).split(" ")[0] || displayName;
        if (profile.role) role = String(profile.role);
        if (!email && profile.email) email = String(profile.email).toLowerCase();
      }
    } catch {
      /* ignore */
    }

    if (!email) email = "connecte@ktp.local";

    return { uid, email, displayName, role };
  } catch {
    return null;
  }
}
