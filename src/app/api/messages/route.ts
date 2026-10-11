import { NextRequest, NextResponse } from "next/server";
import { requireFirebaseUser } from "@/lib/firebase/require-user";
import { createDocument, listCollection } from "@/lib/firebase/db";

export async function GET() {
  const user = await requireFirebaseUser();
  if (!user) return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  const messages = await listCollection("messages", 100);
  return NextResponse.json({ messages });
}

export async function POST(req: NextRequest) {
  const user = await requireFirebaseUser();
  if (!user) return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  const body = await req.json().catch(() => ({}));
  const content = String(body.content || body.message || "").trim();
  if (!content) return NextResponse.json({ error: "Message vide" }, { status: 400 });
  const row = await createDocument("messages", {
    content,
    sender_id: user.uid,
    sender_email: user.email,
    conversation_id: body.conversation_id || "general",
    created_at: new Date().toISOString(),
  });
  return NextResponse.json({ ok: true, message: row });
}
