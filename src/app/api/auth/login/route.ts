import { NextRequest, NextResponse } from "next/server";
import { isFirebaseAuthEnabled } from "@/lib/firebase/config";
import { firebaseSignInWithPassword } from "@/lib/firebase/auth-rest";
import { setFirebaseSessionCookies } from "@/lib/firebase/session";

function hashIp(ip: string): string {
  let h = 0;
  for (let i = 0; i < ip.length; i++) h = (h * 31 + ip.charCodeAt(i)) | 0;
  return `ip_${Math.abs(h)}`;
}

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const email = String(body.email || "")
    .trim()
    .toLowerCase();
  const password = String(body.password || "");

  if (!email || !password) {
    return NextResponse.json({ error: "Email et mot de passe requis." }, { status: 400 });
  }

  // --- Firebase (remplace Supabase Auth) ---
  if (isFirebaseAuthEnabled()) {
    const result = await firebaseSignInWithPassword(email, password);
    if (result.error || !result.data) {
      return NextResponse.json(
        { error: result.error || "Email ou mot de passe incorrect.", code: result.code || "INVALID_CREDENTIALS" },
        { status: result.code === "RATE_LIMITED" ? 429 : 401 }
      );
    }
    const res = NextResponse.json({
      ok: true,
      user: { id: result.data.localId, email: result.data.email },
      provider: "firebase",
    });
    setFirebaseSessionCookies(res, result.data);
    return res;
  }

  // --- Fallback Supabase (si Firebase non configuré) ---
  try {
    const { createClient } = await import("@/lib/supabase/server");
    const { checkLoginRateLimit, recordLoginAttempt } = await import("@/lib/security/rate-limit");
    const ip =
      req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      req.headers.get("x-real-ip") ||
      "unknown";
    const ipHash = hashIp(ip);
    const limit = await checkLoginRateLimit(email);
    if (!limit.allowed) {
      return NextResponse.json(
        { error: `Trop de tentatives. Réessayez dans ${limit.retryAfterMin} minutes.`, code: "RATE_LIMITED" },
        { status: 429 }
      );
    }
    const supabase = await createClient();
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error || !data.user) {
      await recordLoginAttempt(email, false, ipHash);
      return NextResponse.json(
        { error: "Email ou mot de passe incorrect.", code: "INVALID_CREDENTIALS" },
        { status: 401 }
      );
    }
    await recordLoginAttempt(email, true, ipHash);
    return NextResponse.json({ ok: true, user: { id: data.user.id, email: data.user.email }, provider: "supabase" });
  } catch {
    return NextResponse.json(
      { error: "Service d'authentification indisponible. Configurez Firebase.", code: "AUTH_UNAVAILABLE" },
      { status: 503 }
    );
  }
}
