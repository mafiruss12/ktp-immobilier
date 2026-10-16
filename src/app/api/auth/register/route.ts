import { NextRequest, NextResponse } from "next/server";
import { isFirebaseAuthEnabled, firebaseWebConfig } from "@/lib/firebase/config";
import { ensureProfile, setDocument } from "@/lib/firebase/db";
import { setFirebaseSessionCookies } from "@/lib/firebase/session";
import { rateLimit } from "@/lib/security/rate-limit";
import { firebaseSendEmailVerification } from "@/lib/firebase/auth-rest";

export async function POST(req: NextRequest) {
  if (!isFirebaseAuthEnabled()) {
    return NextResponse.json({ error: "Firebase non configuré." }, { status: 503 });
  }
  const body = await req.json().catch(() => ({}));
  const email = String(body.email || "").trim().toLowerCase();
  const password = String(body.password || "");
  const full_name = String(body.full_name || body.fullName || "").trim();
  if (!email || !password) {
    return NextResponse.json({ error: "Email et mot de passe requis." }, { status: 400 });
  }
  if (password.length < 6) {
    return NextResponse.json({ error: "Mot de passe trop court (min. 6)." }, { status: 400 });
  }
  if (!rateLimit(`register:${email}`, 5, 600_000)) {
    return NextResponse.json({ error: "Trop de tentatives." }, { status: 429 });
  }
  const apiKey = firebaseWebConfig.apiKey;
  const resFb = await fetch(
    `https://identitytoolkit.googleapis.com/v1/accounts:signUp?key=${apiKey}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password, returnSecureToken: true }),
    }
  );
  const data = await resFb.json();
  if (!resFb.ok) {
    const msg =
      data?.error?.message === "EMAIL_EXISTS"
        ? "Cet email est déjà utilisé."
        : data?.error?.message || "Inscription impossible.";
    return NextResponse.json({ error: msg }, { status: 400 });
  }
  await ensureProfile(data.localId, email);
  if (full_name) {
    await setDocument("profiles", data.localId, { full_name, email, role: "CLIENT" }, true);
  }
  try {
    await firebaseSendEmailVerification(data.idToken);
  } catch {
    /* ignore */
  }
  const res = NextResponse.json({
    ok: true,
    user: { id: data.localId, email },
    provider: "firebase",
    emailVerificationSent: true,
  });
  setFirebaseSessionCookies(res, {
    idToken: data.idToken,
    refreshToken: data.refreshToken,
    localId: data.localId,
    email,
  });
  return res;
}
