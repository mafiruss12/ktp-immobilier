import { NextRequest, NextResponse } from "next/server";
import { requireFirebaseUser } from "@/lib/firebase/require-user";
import { createDocument, listCollection, setDocument, deleteDocument } from "@/lib/firebase/db";

export async function GET() {
  const user = await requireFirebaseUser();
  if (!user) return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  const all = await listCollection("notifications", 100);
  const mine =
    user.role === "SUPER_ADMIN"
      ? all
      : all.filter((n) => !n.user_id || String(n.user_id) === user.uid);
  return NextResponse.json({ notifications: mine });
}

export async function POST(req: NextRequest) {
  const user = await requireFirebaseUser();
  if (!user) return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  if (!["SUPER_ADMIN", "AGENT"].includes(user.role)) {
    return NextResponse.json({ error: "Accès refusé" }, { status: 403 });
  }
  const body = await req.json().catch(() => ({}));
  const row = await createDocument("notifications", {
    user_id: body.user_id || null,
    title: String(body.title || "Notification"),
    body: String(body.body || ""),
    type: body.type || "INFO",
    read: false,
    created_at: new Date().toISOString(),
    email_to: body.email_to || null,
  });
  if (!row?.id) return NextResponse.json({ error: "Création impossible" }, { status: 500 });
  return NextResponse.json({ ok: true, notification: row });
}

export async function PATCH(req: NextRequest) {
  const user = await requireFirebaseUser();
  if (!user) return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  const body = await req.json().catch(() => ({}));
  const id = String(body.id || "");
  if (!id) return NextResponse.json({ error: "id requis" }, { status: 400 });
  const saved = await setDocument(
    "notifications",
    id,
    { read: body.read !== false, updated_at: new Date().toISOString() },
    true
  );
  if (!saved) return NextResponse.json({ error: "Mise à jour impossible" }, { status: 500 });
  return NextResponse.json({ ok: true });
}

export async function DELETE(req: NextRequest) {
  const user = await requireFirebaseUser();
  if (!user) return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  const body = await req.json().catch(() => ({}));
  const id = String(body.id || "");
  if (!id) return NextResponse.json({ error: "id requis" }, { status: 400 });
  const ok = await deleteDocument("notifications", id);
  if (!ok) return NextResponse.json({ error: "Suppression impossible" }, { status: 500 });
  return NextResponse.json({ ok: true });
}
