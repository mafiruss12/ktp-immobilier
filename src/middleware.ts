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
  response.headers.set("Permissions-Policy", "camera=(), microphone=(), geolocation=(self)");

  // -------- Firebase session --------
  if (isFirebaseAuthEnabled()) {
    const idToken = request.cookies.get(FB_ID_COOKIE)?.value;
    let user: { uid: string; email: string } | null = null;

    if (idToken) {
      const looked = await firebaseLookupIdToken(idToken);
      if (looked.uid && looked.email) {
        user = { uid: looked.uid, email: looked.email.toLowerCase() };
      }
    }

    // Fallback cookies si lookup réseau échoue brièvement
    if (!user) {
      const uid = request.cookies.get(FB_UID_COOKIE)?.value;
      const email = request.cookies.get(FB_EMAIL_COOKIE)?.value;
      if (uid && email && idToken) {
        user = { uid, email: email.toLowerCase() };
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

  // -------- Fallback Supabase (si Firebase off) --------
  try {
    const { createServerClient } = await import("@supabase/ssr");
    let supabaseResponse = NextResponse.next({ request });
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        cookies: {
          getAll() {
            return request.cookies.getAll();
          },
          setAll(cookiesToSet) {
            cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
            supabaseResponse = NextResponse.next({ request });
            cookiesToSet.forEach(({ name, value, options }) =>
              supabaseResponse.cookies.set(name, value, {
                ...options,
                httpOnly: true,
                secure: process.env.NODE_ENV === "production",
                sameSite: "lax",
                path: "/",
              })
            );
          },
        },
      }
    );
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (path.startsWith("/dashboard") && !user) {
      const url = request.nextUrl.clone();
      url.pathname = "/auth/login";
      url.searchParams.set("redirect", path);
      return NextResponse.redirect(url);
    }
    if (
      user &&
      (path.startsWith("/auth/login") || path.startsWith("/auth/register"))
    ) {
      const url = request.nextUrl.clone();
      url.pathname = "/dashboard";
      return NextResponse.redirect(url);
    }
    return supabaseResponse;
  } catch {
    return response;
  }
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
