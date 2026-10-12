import { NextRequest, NextResponse } from "next/server";
import { requireFirebaseUser } from "@/lib/firebase/require-user";
import { createDocument, listCollection, setDocument } from "@/lib/firebase/db";

export async function GET() {
  const user = await requireFirebaseUser();
  if (!user) return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  return NextResponse.json({ missions: await listCollection("missions_verification", 100) });
}

export async function POST(req: NextRequest) {
  const user = await requireFirebaseUser();
  if (!user) return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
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
  });
  return NextResponse.json({ ok: true, mission: row });
}

export async function PATCH(req: NextRequest) {
  const user = await requireFirebaseUser();
  if (!user) return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  const body = await req.json().catch(() => ({}));
  const id = String(body.id || "");
  if (!id) return NextResponse.json({ error: "id requis" }, { status: 400 });
  await setDocument("missions_verification", id, { status: body.status || "OUVERTE", updated_at: new Date().toISOString() }, true);
  return NextResponse.json({ ok: true });
}
