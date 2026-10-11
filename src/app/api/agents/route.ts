import { NextRequest, NextResponse } from "next/server";
import { requireFirebaseRole } from "@/lib/firebase/require-user";
import { listCollection, setDocument, createDocument } from "@/lib/firebase/db";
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
  if (!email || !password) return NextResponse.json({ error: "Email et mot de passe requis" }, { status: 400 });
  const resFb = await fetch(
    `https://identitytoolkit.googleapis.com/v1/accounts:signUp?key=${firebaseWebConfig.apiKey}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password, returnSecureToken: true }),
    }
  );
  const data = await resFb.json();
  if (!resFb.ok) return NextResponse.json({ error: data?.error?.message || "Création impossible" }, { status: 400 });
  await setDocument(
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
  return NextResponse.json({ ok: true, id: data.localId, email, agent_code });
}
