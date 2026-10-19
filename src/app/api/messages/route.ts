import { NextRequest, NextResponse } from "next/server";
import { requireFirebaseUser } from "@/lib/firebase/require-user";
import { createDocument, listCollection } from "@/lib/firebase/db";

export async function GET(req: NextRequest) {
  const user = await requireFirebaseUser();
  if (!user) return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  const peer = req.nextUrl.searchParams.get("peer") || "";
  const conv = req.nextUrl.searchParams.get("conversation_id") || "";
  const messages = await listCollection("messages", 200);
  let filtered = messages;
  if (conv) {
    filtered = messages.filter((m) => String(m.conversation_id) === conv);
  } else if (peer) {
    const cid = [user.uid, peer].sort().join("_");
    filtered = messages.filter(
      (m) =>
        String(m.conversation_id) === cid ||
        (String(m.sender_id) === user.uid && String(m.recipient_id) === peer) ||
        (String(m.sender_id) === peer && String(m.recipient_id) === user.uid)
    );
  } else {
    filtered = messages.filter(
      (m) =>
        String(m.sender_id) === user.uid ||
        String(m.recipient_id) === user.uid ||
        String(m.conversation_id) === "general"
    );
  }
  filtered.sort((a, b) => String(a.created_at || "").localeCompare(String(b.created_at || "")));
  return NextResponse.json({ messages: filtered, me: user.uid });
}

export async function POST(req: NextRequest) {
  const user = await requireFirebaseUser();
  if (!user) return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  const body = await req.json().catch(() => ({}));
  const content = String(body.content || body.message || "").trim();
  if (!content) return NextResponse.json({ error: "Message vide" }, { status: 400 });
  const recipient_id = body.recipient_id ? String(body.recipient_id) : null;
  const bien_id = body.bien_id ? String(body.bien_id) : null;
  const conversation_id = recipient_id
    ? [user.uid, recipient_id].sort().join("_") + (bien_id ? `_bien_${bien_id}` : "")
    : String(body.conversation_id || (bien_id ? `bien_${bien_id}` : "general"));
  const now = new Date().toISOString();
  const row = await createDocument("messages", {
    content,
    sender_id: user.uid,
    sender_email: user.email,
    recipient_id,
    conversation_id,
    created_at: now,
  
    bien_id,
    });
  // notification pour destinataire
  if (recipient_id) {
    await createDocument("notifications", {
      user_id: recipient_id,
      title: "Nouveau message",
      body: content.slice(0, 120),
      type: "CHAT",
      read: false,
      created_at: now,
      link: "/dashboard/messages",
    });
  }
  return NextResponse.json({ ok: true, message: row });
}
