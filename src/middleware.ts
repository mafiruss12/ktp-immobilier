import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

const ADMIN_PREFIXES = [
  "/dashboard/utilisateurs",
  "/dashboard/agents",
  "/dashboard/invest/kyc",
  "/dashboard/securite",
  "/dashboard/finances",
  "/dashboard/activite",
  "/api/admin",
  "/api/agents",
  "/api/backup",
];

export async function middleware(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet: { name: string; value: string; options?: Record<string, unknown> }[]) {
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

  // getUser() valide le JWT côté Auth server (pas seulement lecture cookie locale)
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const path = request.nextUrl.pathname;

  if (path.startsWith("/dashboard") && !user) {
    const url = request.nextUrl.clone();
    url.pathname = "/auth/login";
    url.searchParams.set("redirect", path);
    return NextResponse.redirect(url);
  }

  if (user && path.startsWith("/dashboard")) {
    // Email non vérifié → logout soft + login
    const isOAuth = Boolean(user.app_metadata?.provider && user.app_metadata.provider !== "email");
    if (!user.email_confirmed_at && !isOAuth) {
      await supabase.auth.signOut();
      const url = request.nextUrl.clone();
      url.pathname = "/auth/login";
      url.searchParams.set("error", "email_not_verified");
      return NextResponse.redirect(url);
    }

    // Routes admin : rôle depuis la DB uniquement
    if (ADMIN_PREFIXES.some((p) => path.startsWith(p))) {
      const { data: profile } = await supabase
        .from("profiles")
        .select("role, is_active")
        .eq("id", user.id)
        .maybeSingle();
      if (!profile || profile.is_active === false || profile.role !== "SUPER_ADMIN") {
        const url = request.nextUrl.clone();
        url.pathname = "/dashboard";
        url.searchParams.set("error", "forbidden");
        return NextResponse.redirect(url);
      }
    }
  }

  if (
    (path.startsWith("/auth/login") || path.startsWith("/auth/register")) &&
    user &&
    !path.startsWith("/auth/reset-password")
  ) {
    const url = request.nextUrl.clone();
    url.pathname = "/dashboard";
    return NextResponse.redirect(url);
  }

  // Headers sécurité de base
  supabaseResponse.headers.set("X-Frame-Options", "DENY");
  supabaseResponse.headers.set("X-Content-Type-Options", "nosniff");
  supabaseResponse.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  supabaseResponse.headers.set("Permissions-Policy", "camera=(), microphone=(), geolocation=(self)");

  return supabaseResponse;
}

export const config = {
  matcher: ["/dashboard/:path*", "/auth/login", "/auth/register", "/api/admin/:path*", "/api/agents/:path*", "/api/backup/:path*"],
};
