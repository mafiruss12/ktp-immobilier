import { NextRequest, NextResponse } from "next/server";
import { requireFirebaseRole } from "@/lib/firebase/require-user";
import { listCollection, setDocument } from "@/lib/firebase/db";
import { firebaseWebConfig } from "@/lib/firebase/config";
import { getGoogleAccessToken } from "@/lib/firebase/firestore";

export async function GET() {
  const r = await requireFirebaseRole(["SUPER_ADMIN", "AGENT"]);
  if (r.error || !r.user) return NextResponse.json({ error: r.error }, { status: r.status });
  const users = await listCollection("profiles", 300);
  return NextResponse.json({ users });
}

export async function PATCH(req: NextRequest) {
  const r = await requireFirebaseRole(["SUPER_ADMIN"]);
  if (r.error || !r.user) return NextResponse.json({ error: r.error }, { status: r.status });
  const body = await req.json().catch(() => ({}));
  const id = String(body.id || "");
  if (!id) return NextResponse.json({ error: "id requis" }, { status: 400 });

  if (body.role) {
    await setDocument(
      "profiles",
      id,
      { role: String(body.role), updated_at: new Date().toISOString() },
      true
    );
  }
  if (body.is_active !== undefined) {
    await setDocument(
      "profiles",
      id,
      { is_active: Boolean(body.is_active), updated_at: new Date().toISOString() },
      true
    );
  }

  // Reset password via Identity Toolkit (accounts:update needs oob or admin SDK)
  // Use Firebase Auth REST with Google OAuth access token + Identity Toolkit admin
  if (body.new_password) {
    const pwd = String(body.new_password);
    if (pwd.length < 6) {
      return NextResponse.json({ error: "Mot de passe trop court" }, { status: 400 });
    }
    const token = await getGoogleAccessToken();
    if (!token) return NextResponse.json({ error: "Admin token indisponible" }, { status: 500 });
    // Lookup email from profile
    const users = await listCollection("profiles", 300);
    const profile = users.find((u) => String(u.id) === id);
    const email = String(profile?.email || body.email || "");
    if (!email) return NextResponse.json({ error: "Email utilisateur introuvable" }, { status: 400 });

    // accounts:lookup then accounts:update via Identity Toolkit with API key + password reset oob is limited
    // Workaround: signUp is not possible; use Firebase Admin-like endpoint
    const res = await fetch(
      `https://identitytoolkit.googleapis.com/v1/projects/${firebaseWebConfig.projectId}/accounts:update`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ localId: id, password: pwd }),
      }
    );
    if (!res.ok) {
      const err = await res.text();
      return NextResponse.json(
        { error: `Reset MDP impossible: ${err.slice(0, 180)}` },
        { status: 400 }
      );
    }
  }

  return NextResponse.json({ ok: true });
}
