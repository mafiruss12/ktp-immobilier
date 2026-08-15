import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { checkLoginRateLimit, recordLoginAttempt } from "@/lib/security/rate-limit";

function hashIp(ip: string): string {
  // simple non-reversible-ish hash for logs (not crypto identity)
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

  const ip =
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    req.headers.get("x-real-ip") ||
    "unknown";
  const ipHash = hashIp(ip);

  const limit = await checkLoginRateLimit(email);
  if (!limit.allowed) {
    return NextResponse.json(
      {
        error: `Trop de tentatives. Réessayez dans ${limit.retryAfterMin} minutes.`,
        code: "RATE_LIMITED",
      },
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

  // Email vérifié obligatoire (sauf OAuth déjà géré ailleurs)
  const verified = Boolean(data.user.email_confirmed_at);
  if (!verified) {
    await supabase.auth.signOut();
    await recordLoginAttempt(email, false, ipHash);
    return NextResponse.json(
      {
        error:
          "Email non vérifié. Consultez votre boîte mail pour activer le compte avant de vous connecter.",
        code: "EMAIL_NOT_VERIFIED",
      },
      { status: 403 }
    );
  }

  // Compte actif côté profiles
  const { data: profile } = await supabase
    .from("profiles")
    .select("role, is_active")
    .eq("id", data.user.id)
    .maybeSingle();

  if (profile && profile.is_active === false) {
    await supabase.auth.signOut();
    await recordLoginAttempt(email, false, ipHash);
    return NextResponse.json(
      { error: "Compte désactivé. Contactez l'administrateur.", code: "ACCOUNT_DISABLED" },
      { status: 403 }
    );
  }

  await recordLoginAttempt(email, true, ipHash);

  // Rôle renvoyé uniquement à titre d'info UI — la sécurité réelle reste serveur/RLS
  return NextResponse.json({
    ok: true,
    role: profile?.role || "CLIENT",
    user_id: data.user.id,
  });
}
