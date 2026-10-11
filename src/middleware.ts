import { NextResponse, type NextRequest } from "next/server";
import { firebaseLookupIdToken } from "@/lib/firebase/auth-rest";
import { isFirebaseAuthEnabled } from "@/lib/firebase/config";
import {
  FB_EMAIL_COOKIE,
  FB_ID_COOKIE,
  FB_UID_COOKIE,
  getAdminEmails,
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

  // Auth uniquement Firebase (Supabase Auth désactivé côté middleware)
  if (!isFirebaseAuthEnabled()) {
    // Sans config Firebase, on laisse passer login/register uniquement
    if (path.startsWith("/dashboard") || path.startsWith("/api/admin")) {
      const url = request.nextUrl.clone();
      url.pathname = "/auth/login";
      return NextResponse.redirect(url);
    }
    return response;
  }

  const idToken = request.cookies.get(FB_ID_COOKIE)?.value;
  let user: { uid: string; email: string } | null = null;

  if (idToken) {
    const looked = await firebaseLookupIdToken(idToken);
    if (looked.uid && looked.email) {
      user = { uid: looked.uid, email: looked.email.toLowerCase() };
    } else {
      const uid = request.cookies.get(FB_UID_COOKIE)?.value;
      const email = request.cookies.get(FB_EMAIL_COOKIE)?.value;
      if (uid && email) user = { uid, email: email.toLowerCase() };
    }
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
