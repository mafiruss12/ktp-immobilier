import { NextRequest, NextResponse } from "next/server";
import { requireFirebaseUser } from "@/lib/firebase/require-user";
import { createDocument, listCollection, setDocument } from "@/lib/firebase/db";

export async function GET() {
  const user = await requireFirebaseUser();
  if (!user) return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  const docs = await listCollection("kyc_documents", 100);
  return NextResponse.json({ docs });
}

export async function POST(req: NextRequest) {
  const user = await requireFirebaseUser();
  if (!user) return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  const body = await req.json().catch(() => ({}));
  const full_name = String(body.full_name || "").trim();
  if (!full_name) return NextResponse.json({ error: "Nom requis" }, { status: 400 });
  const row = await createDocument("kyc_documents", {
    full_name,
    doc_type: body.doc_type || "CNI",
    notes: body.notes || null,
    status: "EN_ATTENTE",
    created_by: user.uid,
    created_at: new Date().toISOString(),
  });
  return NextResponse.json({ ok: true, doc: row });
}

export async function PATCH(req: NextRequest) {
  const user = await requireFirebaseUser();
  if (!user) return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  const body = await req.json().catch(() => ({}));
  const id = String(body.id || "");
  if (!id) return NextResponse.json({ error: "id requis" }, { status: 400 });
  await setDocument("kyc_documents", id, { status: body.status || "EN_ATTENTE", updated_at: new Date().toISOString() }, true);
  return NextResponse.json({ ok: true });
}
