import { NextRequest, NextResponse } from "next/server";
import { requireFirebaseRole, requireFirebaseUser } from "@/lib/firebase/require-user";
import { listCollection, setDocument, deleteDocument } from "@/lib/firebase/db";
import { firebaseWebConfig } from "@/lib/firebase/config";

export async function GET() {
  const r = await requireFirebaseRole(["SUPER_ADMIN", "AGENT"]);
  if (r.error || !r.user) return NextResponse.json({ error: r.error }, { status: r.status });
  const profiles = await listCollection("profiles", 200);
  return NextResponse.json({ agents: profiles.filter((p) => p.role === "AGENT") });
}

export async function POST(req: NextRequest) {
  const r = await requireFirebaseRole(["SUPER_ADMIN"]);
  if (r.error || !r.user) return NextResponse.json({ error: r.error }, { status: r.status });
  const body = await req.json().catch(() => ({}));
  const email = String(body.email || "").trim().toLowerCase();
  const password = String(body.password || "");
  const full_name = String(body.full_name || "").trim();
  const agent_code = String(body.agent_code || "").trim();
  const phone = String(body.phone || "").trim();
  if (!email || !password) {
    return NextResponse.json({ error: "Email et mot de passe requis" }, { status: 400 });
  }
  if (!firebaseWebConfig.apiKey) {
    return NextResponse.json({ error: "Firebase non configuré" }, { status: 500 });
  }
  const resFb = await fetch(
    `https://identitytoolkit.googleapis.com/v1/accounts:signUp?key=${firebaseWebConfig.apiKey}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password, returnSecureToken: true }),
    }
  );
  const data = await resFb.json();
  if (!resFb.ok) {
    return NextResponse.json({ error: data?.error?.message || "Création compte impossible" }, { status: 400 });
  }
  const saved = await setDocument(
    "profiles",
    data.localId,
    {
      email,
      full_name: full_name || email.split("@")[0],
      role: "AGENT",
      agent_code: agent_code || null,
      phone: phone || null,
      is_active: true,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    },
    true
  );
  if (!saved) {
    return NextResponse.json({ error: "Profil agent non enregistré" }, { status: 500 });
  }
  return NextResponse.json({ ok: true, id: data.localId, email, agent_code });
}

export async function PATCH(req: NextRequest) {
  const r = await requireFirebaseRole(["SUPER_ADMIN"]);
  if (r.error || !r.user) return NextResponse.json({ error: r.error }, { status: r.status });
  const body = await req.json().catch(() => ({}));
  const id = String(body.id || "");
  if (!id) return NextResponse.json({ error: "id requis" }, { status: 400 });
  const patch: Record<string, unknown> = { updated_at: new Date().toISOString() };
  for (const k of ["full_name", "phone", "agent_code", "is_active"]) {
    if (k in body) patch[k] = body[k];
  }
  const saved = await setDocument("profiles", id, patch, true);
  if (!saved) return NextResponse.json({ error: "Modification impossible" }, { status: 500 });
  return NextResponse.json({ ok: true });
}

export async function DELETE(req: NextRequest) {
  const r = await requireFirebaseRole(["SUPER_ADMIN"]);
  if (r.error || !r.user) return NextResponse.json({ error: r.error }, { status: r.status });
  const body = await req.json().catch(() => ({}));
  const id = String(body.id || "");
  if (!id) return NextResponse.json({ error: "id requis" }, { status: 400 });
  // Désactive plutôt que supprimer le compte Auth (plus sûr)
  const saved = await setDocument(
    "profiles",
    id,
    { is_active: false, role: "CLIENT", updated_at: new Date().toISOString() },
    true
  );
  if (!saved) return NextResponse.json({ error: "Désactivation impossible" }, { status: 500 });
  return NextResponse.json({ ok: true, deactivated: true });
}
