import { NextRequest, NextResponse } from "next/server";
import { isFirebaseAuthEnabled, firebaseWebConfig } from "@/lib/firebase/config";
import { ensureProfile, setDocument } from "@/lib/firebase/db";
import { setFirebaseSessionCookies } from "@/lib/firebase/session";
import { rateLimitAsync, clientIp } from "@/lib/security/rate-limit";
import { firebaseSendEmailVerification } from "@/lib/firebase/auth-rest";

/** Rôles autorisés à l'inscription publique (jamais SUPER_ADMIN / AGENT libre) */
const PUBLIC_ROLES = new Set(["CLIENT", "PROPRIETAIRE", "INVESTISSEUR"]);

export async function POST(req: NextRequest) {
  if (!isFirebaseAuthEnabled()) {
    return NextResponse.json({ error: "Firebase non configuré." }, { status: 503 });
  }
  const body = await req.json().catch(() => ({}));
  const email = String(body.email || "").trim().toLowerCase();
  const password = String(body.password || "");
  const full_name = String(body.full_name || body.fullName || "").trim();
  const rawRole = String(body.role || body.intent || "CLIENT").toUpperCase();
  const role = PUBLIC_ROLES.has(rawRole) ? rawRole : "CLIENT";

  if (!email || !password) {
    return NextResponse.json({ error: "Email et mot de passe requis." }, { status: 400 });
  }
  if (password.length < 6) {
    return NextResponse.json({ error: "Mot de passe trop court (min. 6)." }, { status: 400 });
  }
  const ip = clientIp(req);
  const okEmail = await rateLimitAsync(`register:email:${email}`, 5, 600_000);
  const okIp = await rateLimitAsync(`register:ip:${ip}`, 10, 600_000);
  if (!okEmail || !okIp) {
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
  await setDocument(
    "profiles",
    data.localId,
    {
      email,
      full_name: full_name || email.split("@")[0],
      role,
      intent: role,
      onboarding_done: false,
      updated_at: new Date().toISOString(),
    },
    true
  );

  try {
    await firebaseSendEmailVerification(data.idToken);
  } catch {
    /* ignore */
  }

  const res = NextResponse.json({
    ok: true,
    user: { id: data.localId, email, role },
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
