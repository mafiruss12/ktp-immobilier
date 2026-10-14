import { NextRequest, NextResponse } from "next/server";
import { requireFirebaseUser } from "@/lib/firebase/require-user";
import { createDocument, setDocument, deleteDocument, listVisites } from "@/lib/firebase/db";

export async function GET() {
  const user = await requireFirebaseUser();
  if (!user) return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  return NextResponse.json({ visites: await listVisites() });
}

export async function POST(req: NextRequest) {
  const user = await requireFirebaseUser();
  if (!user) return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  const body = await req.json().catch(() => ({}));
  const bien_id = String(body.bien_id || "").trim();
  if (!bien_id) return NextResponse.json({ error: "Bien requis" }, { status: 400 });
  const now = new Date().toISOString();
  const row = await createDocument("visites", {
    bien_id,
    client_id: body.client_id || user.uid,
    agent_id: body.agent_id || (["AGENT", "SUPER_ADMIN"].includes(user.role) ? user.uid : null),
    status: body.status || "DEMANDE",
    date_souhaitee: body.date_souhaitee || null,
    notes_client: body.notes_client || body.notes || null,
    created_at: now,
    updated_at: now,
  });
  if (!row?.id) {
    return NextResponse.json({ error: "Création visite impossible" }, { status: 500 });
  }
  return NextResponse.json({ ok: true, visite: row });
}

export async function PATCH(req: NextRequest) {
  const user = await requireFirebaseUser();
  if (!user) return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  const body = await req.json().catch(() => ({}));
  const id = String(body.id || "");
  if (!id) return NextResponse.json({ error: "id requis" }, { status: 400 });
  const patch: Record<string, unknown> = { updated_at: new Date().toISOString() };
  for (const k of ["status", "date_confirmee", "date_souhaitee", "notes_client", "agent_id"]) {
    if (k in body) patch[k] = body[k];
  }
  const saved = await setDocument("visites", id, patch, true);
  if (!saved) return NextResponse.json({ error: "Mise à jour impossible" }, { status: 500 });
  return NextResponse.json({ ok: true });
}

export async function DELETE(req: NextRequest) {
  const user = await requireFirebaseUser();
  if (!user) return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  if (!["SUPER_ADMIN", "AGENT"].includes(user.role)) {
    return NextResponse.json({ error: "Accès refusé" }, { status: 403 });
  }
  const body = await req.json().catch(() => ({}));
  const id = String(body.id || "");
  if (!id) return NextResponse.json({ error: "id requis" }, { status: 400 });
  const ok = await deleteDocument("visites", id);
  if (!ok) return NextResponse.json({ error: "Suppression impossible" }, { status: 500 });
  return NextResponse.json({ ok: true });
}
