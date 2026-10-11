import { NextRequest, NextResponse } from "next/server";
import { requireFirebaseUser } from "@/lib/firebase/require-user";
import { createDocument, listVisites } from "@/lib/firebase/db";

export async function GET() {
  const user = await requireFirebaseUser();
  if (!user) return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  const rows = await listVisites();
  return NextResponse.json({ visites: rows });
}

export async function POST(req: NextRequest) {
  const user = await requireFirebaseUser();
  if (!user) return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  const body = await req.json().catch(() => ({}));
  const row = await createDocument("visites", {
    bien_id: body.bien_id || null,
    client_id: user.uid,
    agent_id: null,
    status: "DEMANDE",
    notes_client: body.notes || null,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  });
  return NextResponse.json({ ok: true, visite: row });
}
