import { NextRequest, NextResponse } from "next/server";
import { isFirebaseAuthEnabled } from "@/lib/firebase/config";
import { firebaseSignInWithPassword } from "@/lib/firebase/auth-rest";
import { setFirebaseSessionCookies } from "@/lib/firebase/session";
import { ensureProfile } from "@/lib/firebase/db";
import { rateLimitAsync, clientIp } from "@/lib/security/rate-limit";
import { assertCsrf, createCsrfToken, setCsrfCookie } from "@/lib/security/csrf";

export async function GET() {
  // Émet un jeton CSRF pour le formulaire de login
  const token = createCsrfToken();
  const res = NextResponse.json({ csrf: token });
  setCsrfCookie(res, token);
  return res;
}

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const email = String(body.email || "").trim().toLowerCase();
  const password = String(body.password || "");
  if (!email || !password) {
    return NextResponse.json({ error: "Email et mot de passe requis." }, { status: 400 });
  }
  if (!isFirebaseAuthEnabled()) {
    return NextResponse.json({ error: "Firebase non configuré." }, { status: 503 });
  }

  // CSRF : en production, exige le header si le cookie est présent
  if (process.env.NODE_ENV === "production" && req.cookies.get("ktp_csrf")?.value) {
    if (!assertCsrf(req)) {
      return NextResponse.json(
        { error: "Session de sécurité expirée. Rechargez la page.", code: "CSRF" },
        { status: 403 }
      );
    }
  }

  const ip = clientIp(req);
  const allowedEmail = await rateLimitAsync(`login:email:${email}`, 20, 300_000);
  const allowedIp = await rateLimitAsync(`login:ip:${ip}`, 40, 300_000);
  if (!allowedEmail || !allowedIp) {
    return NextResponse.json(
      { error: "Trop de tentatives. Réessayez plus tard.", code: "RATE_LIMITED" },
      { status: 429 }
    );
  }

  const result = await firebaseSignInWithPassword(email, password);
  if ("error" in result) {
    return NextResponse.json(
      {
        error: result.error || "Email ou mot de passe incorrect.",
        code: "INVALID_CREDENTIALS",
      },
      { status: 401 }
    );
  }
  await ensureProfile(result.data.localId, result.data.email);
  const res = NextResponse.json({
    ok: true,
    user: { id: result.data.localId, email: result.data.email },
    provider: "firebase",
  });
  setFirebaseSessionCookies(res, result.data);
  // Nouveau CSRF après login
  setCsrfCookie(res, createCsrfToken());
  return res;
}
