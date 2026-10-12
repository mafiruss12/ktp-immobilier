import { NextRequest, NextResponse } from "next/server";
import { requireFirebaseUser } from "@/lib/firebase/require-user";
import { setDocument, getProfile } from "@/lib/firebase/db";
import { firebaseChangePassword, firebaseSignInWithPassword } from "@/lib/firebase/auth-rest";

export async function GET() {
  const user = await requireFirebaseUser();
  if (!user) return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  const profile = await getProfile(user.uid);
  return NextResponse.json({ profile: profile || user.profile, email: user.email, role: user.role });
}

export async function PATCH(req: NextRequest) {
  const user = await requireFirebaseUser();
  if (!user) return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  const body = await req.json().catch(() => ({}));

  // Profile fields
  if (body.full_name !== undefined || body.phone !== undefined || body.two_factor_enabled !== undefined) {
    const patch: Record<string, unknown> = { updated_at: new Date().toISOString() };
    if (body.full_name !== undefined) patch.full_name = String(body.full_name).trim();
    if (body.phone !== undefined) patch.phone = String(body.phone).trim() || null;
    if (body.two_factor_enabled !== undefined) patch.two_factor_enabled = Boolean(body.two_factor_enabled);
    await setDocument("profiles", user.uid, patch, true);
  }

  // Password change: needs current password
  if (body.new_password) {
    const current = String(body.current_password || "");
    const next = String(body.new_password || "");
    if (next.length < 6) {
      return NextResponse.json({ error: "Nouveau mot de passe trop court (min. 6)." }, { status: 400 });
    }
    if (!current) {
      return NextResponse.json({ error: "Mot de passe actuel requis." }, { status: 400 });
    }
    const signIn = await firebaseSignInWithPassword(user.email, current);
    if (signIn.error || !signIn.data) {
      return NextResponse.json({ error: "Mot de passe actuel incorrect." }, { status: 400 });
    }
    const ch = await firebaseChangePassword(signIn.data.idToken, next);
    if (!ch.ok) {
      return NextResponse.json({ error: ch.error || "Changement impossible" }, { status: 400 });
    }
  }

  const profile = await getProfile(user.uid);
  return NextResponse.json({ ok: true, profile });
}
