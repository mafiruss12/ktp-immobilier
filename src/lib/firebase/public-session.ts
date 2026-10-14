import { cookies } from "next/headers";
import { isFirebaseAuthEnabled } from "@/lib/firebase/config";
import { firebaseLookupIdToken } from "@/lib/firebase/auth-rest";
import {
  FB_EMAIL_COOKIE,
  FB_ID_COOKIE,
  FB_UID_COOKIE,
} from "@/lib/firebase/session";

export type PublicSession = {
  uid: string;
  email: string;
  displayName: string;
} | null;

/**
 * Session légère pour les pages publiques (accueil, annonces…).
 * Ne redirige jamais — retourne null si non connecté.
 */
export async function getPublicSession(): Promise<PublicSession> {
  if (!isFirebaseAuthEnabled()) return null;

  try {
    const jar = await cookies();
    const idToken = jar.get(FB_ID_COOKIE)?.value;
    let uid = jar.get(FB_UID_COOKIE)?.value || "";
    let email = (jar.get(FB_EMAIL_COOKIE)?.value || "").toLowerCase();

    if (idToken) {
      const looked = await firebaseLookupIdToken(idToken);
      if (looked.uid && looked.email) {
        uid = looked.uid;
        email = looked.email.toLowerCase();
      }
    }

    if (!uid || !email) return null;

    const displayName = email.split("@")[0] || "Compte";
    return { uid, email, displayName };
  } catch {
    return null;
  }
}
