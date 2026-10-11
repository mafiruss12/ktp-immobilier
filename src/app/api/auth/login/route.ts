import { NextRequest, NextResponse } from "next/server";
import { isFirebaseAuthEnabled } from "@/lib/firebase/config";
import { firebaseSignInWithPassword } from "@/lib/firebase/auth-rest";
import { setFirebaseSessionCookies } from "@/lib/firebase/session";
import { ensureProfile } from "@/lib/firebase/db";
import { rateLimit } from "@/lib/security/rate-limit";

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
  if (!rateLimit(`login:${email}`, 20, 300_000)) {
    return NextResponse.json({ error: "Trop de tentatives. Réessayez plus tard.", code: "RATE_LIMITED" }, { status: 429 });
  }
  const result = await firebaseSignInWithPassword(email, password);
  if (result.error || !result.data) {
    return NextResponse.json(
      { error: result.error || "Email ou mot de passe incorrect.", code: result.code || "INVALID_CREDENTIALS" },
      { status: result.code === "RATE_LIMITED" ? 429 : 401 }
    );
  }
  await ensureProfile(result.data.localId, result.data.email);
  const res = NextResponse.json({
    ok: true,
    user: { id: result.data.localId, email: result.data.email },
    provider: "firebase",
  });
  setFirebaseSessionCookies(res, result.data);
  return res;
}
