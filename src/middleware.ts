import { NextResponse, type NextRequest } from "next/server";
import { firebaseLookupIdToken, firebaseRefreshIdToken } from "@/lib/firebase/auth-rest";
import { isFirebaseAuthEnabled } from "@/lib/firebase/config";
import {
  FB_EMAIL_COOKIE,
  FB_ID_COOKIE,
  FB_REFRESH_COOKIE,
  FB_UID_COOKIE,
  getAdminEmails,
  setFirebaseSessionCookies,
} from "@/lib/firebase/session";

const ADMIN_PREFIXES = [
  "/dashboard/utilisateurs",
  "/dashboard/parametres",
  "/api/admin",
  "/api/backup",
];

export async function middleware(request: NextRequest) {
  const path = request.nextUrl.pathname;
  const response = NextResponse.next({ request });

  response.headers.set("X-Frame-Options", "DENY");
  response.headers.set("X-Content-Type-Options", "nosniff");
  response.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  response.headers.set(
    "Permissions-Policy",
    "camera=(), microphone=(), geolocation=(self)"
  );

  if (!isFirebaseAuthEnabled()) {
    if (path.startsWith("/dashboard") || path.startsWith("/api/admin")) {
      const url = request.nextUrl.clone();
      url.pathname = "/auth/login";
      return NextResponse.redirect(url);
    }
    return response;
  }

  const idToken = request.cookies.get(FB_ID_COOKIE)?.value;
  const refreshToken = request.cookies.get(FB_REFRESH_COOKIE)?.value;
  const cookieUid = request.cookies.get(FB_UID_COOKIE)?.value || "";
  const cookieEmail = (request.cookies.get(FB_EMAIL_COOKIE)?.value || "").toLowerCase();

  let user: { uid: string; email: string } | null = null;

  if (idToken) {
    const looked = await firebaseLookupIdToken(idToken);
    if (looked.uid && looked.email) {
      user = { uid: looked.uid, email: looked.email.toLowerCase() };
    }
  }

  // Token expiré / absent → tenter refresh (garde la session en naviguant)
  if (!user && refreshToken) {
    const refreshed = await firebaseRefreshIdToken(refreshToken);
    if (!("error" in refreshed) && refreshed.idToken) {
      const looked = await firebaseLookupIdToken(refreshed.idToken);
      const uid = looked.uid || refreshed.localId || cookieUid;
      const email = (looked.email || cookieEmail || "").toLowerCase();
      if (uid && email) {
        user = { uid, email };
        setFirebaseSessionCookies(response, {
          idToken: refreshed.idToken,
          refreshToken: refreshed.refreshToken,
          localId: uid,
          email,
          expiresIn: refreshed.expiresIn,
        });
      }
    }
  }

  // Dernier recours : cookies uid + email (session « soft » 30 j)
  if (!user && cookieUid && cookieEmail) {
    user = { uid: cookieUid, email: cookieEmail };
  }

  if (path.startsWith("/dashboard") && !user) {
    const url = request.nextUrl.clone();
    url.pathname = "/auth/login";
    url.searchParams.set("redirect", path);
    return NextResponse.redirect(url);
  }

  if (user && path.startsWith("/dashboard")) {
    if (ADMIN_PREFIXES.some((p) => path.startsWith(p))) {
      const admins = getAdminEmails();
      if (!admins.includes(user.email)) {
        const url = request.nextUrl.clone();
        url.pathname = "/dashboard";
        url.searchParams.set("error", "forbidden");
        return NextResponse.redirect(url);
      }
    }
  }

  if (
    user &&
    (path.startsWith("/auth/login") || path.startsWith("/auth/register")) &&
    !path.startsWith("/auth/reset-password")
  ) {
    const url = request.nextUrl.clone();
    url.pathname = "/dashboard";
    return NextResponse.redirect(url);
  }

  return response;
}

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/auth/login",
    "/auth/register",
    "/api/admin/:path*",
    "/api/agents/:path*",
    "/api/backup/:path*",
  ],
};
