import { NextRequest, NextResponse } from "next/server";
import { requireFirebaseUser } from "@/lib/firebase/require-user";
import { createDocument, listCollection, setDocument, deleteDocument } from "@/lib/firebase/db";

export async function GET() {
  const user = await requireFirebaseUser();
  if (!user) return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  return NextResponse.json({ missions: await listCollection("missions_verification", 100) });
}

export async function POST(req: NextRequest) {
  const user = await requireFirebaseUser();
  if (!user) return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  if (!["SUPER_ADMIN", "AGENT"].includes(user.role)) {
    return NextResponse.json({ error: "Accès refusé" }, { status: 403 });
  }
  const body = await req.json().catch(() => ({}));
  const title = String(body.title || "").trim();
  if (!title) return NextResponse.json({ error: "Titre requis" }, { status: 400 });
  const row = await createDocument("missions_verification", {
    title,
    location: body.location || null,
    notes: body.notes || null,
    status: "OUVERTE",
    created_by: user.uid,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  });
  if (!row?.id) {
    return NextResponse.json({ error: "Création mission impossible" }, { status: 500 });
  }
  return NextResponse.json({ ok: true, mission: row });
}

export async function PATCH(req: NextRequest) {
  const user = await requireFirebaseUser();
  if (!user) return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  const body = await req.json().catch(() => ({}));
  const id = String(body.id || "");
  if (!id) return NextResponse.json({ error: "id requis" }, { status: 400 });
  const patch: Record<string, unknown> = { updated_at: new Date().toISOString() };
  for (const k of ["status", "title", "location", "notes"]) {
    if (k in body) patch[k] = body[k];
  }
  const saved = await setDocument("missions_verification", id, patch, true);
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
  const ok = await deleteDocument("missions_verification", id);
  if (!ok) return NextResponse.json({ error: "Suppression impossible" }, { status: 500 });
  return NextResponse.json({ ok: true });
}
