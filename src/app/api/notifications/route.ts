import { NextRequest, NextResponse } from "next/server";
import { requireFirebaseUser } from "@/lib/firebase/require-user";
import { createDocument, listCollection, setDocument } from "@/lib/firebase/db";

export async function GET() {
  const user = await requireFirebaseUser();
  if (!user) return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  const all = await listCollection("notifications", 150);
  const mine = all
    .filter((n) => !n.user_id || String(n.user_id) === user.uid)
    .sort((a, b) => String(b.created_at || "").localeCompare(String(a.created_at || "")));
  return NextResponse.json({ notifications: mine });
}

export async function PATCH(req: NextRequest) {
  const user = await requireFirebaseUser();
  if (!user) return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  const body = await req.json().catch(() => ({}));
  const id = String(body.id || "");
  if (!id) return NextResponse.json({ error: "id requis" }, { status: 400 });
  await setDocument("notifications", id, { read: true, read_at: new Date().toISOString() }, true);
  return NextResponse.json({ ok: true });
}

export async function POST(req: NextRequest) {
  const user = await requireFirebaseUser();
  if (!user) return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  if (user.role !== "SUPER_ADMIN") {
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
  return NextResponse.json({ ok: true, notification: row });
}
