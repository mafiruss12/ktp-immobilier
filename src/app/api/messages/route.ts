import { NextRequest, NextResponse } from "next/server";
import { requireFirebaseUser } from "@/lib/firebase/require-user";
import {
  createDocument,
  listCollection,
  getBien,
  createNotification,
} from "@/lib/firebase/db";

function convId(uid: string, peer: string | null, bienId: string | null) {
  if (peer) {
    const base = [uid, peer].sort().join("_");
    return bienId ? `${base}_bien_${bienId}` : base;
  }
  if (bienId) return `bien_${bienId}`;
  return "general";
}

export async function GET(req: NextRequest) {
  const user = await requireFirebaseUser();
  if (!user) return NextResponse.json({ error: "Non authentifié" }, { status: 401 });

  const peer = req.nextUrl.searchParams.get("peer") || "";
  const conv = req.nextUrl.searchParams.get("conversation_id") || "";
  const bienId = req.nextUrl.searchParams.get("bien_id") || "";

  const messages = await listCollection("messages", 300);
  let filtered = messages;

  if (conv) {
    filtered = messages.filter((m) => String(m.conversation_id) === conv);
  } else if (peer) {
    const cid = convId(user.uid, peer, bienId || null);
    const cidNoBien = convId(user.uid, peer, null);
    filtered = messages.filter((m) => {
      const c = String(m.conversation_id || "");
      const matchConv = c === cid || c === cidNoBien || c.startsWith(cidNoBien);
      const matchPair =
        (String(m.sender_id) === user.uid && String(m.recipient_id) === peer) ||
        (String(m.sender_id) === peer && String(m.recipient_id) === user.uid);
      const matchBien = !bienId || String(m.bien_id || "") === bienId || c.includes(`_bien_${bienId}`);
      return (matchConv || matchPair) && matchBien;
    });
  } else if (bienId) {
    filtered = messages.filter(
      (m) =>
        String(m.bien_id) === bienId ||
        String(m.conversation_id || "").includes(`bien_${bienId}`)
    );
  } else {
    filtered = messages.filter(
      (m) =>
        String(m.sender_id) === user.uid ||
        String(m.recipient_id) === user.uid ||
        String(m.conversation_id) === "general"
    );
  }

  filtered.sort((a, b) =>
    String(a.created_at || "").localeCompare(String(b.created_at || ""))
  );

  let bien: Record<string, unknown> | null = null;
  if (bienId) {
    bien = (await getBien(bienId)) as Record<string, unknown> | null;
  }

  return NextResponse.json({ messages: filtered, me: user.uid, bien });
}

export async function POST(req: NextRequest) {
  const user = await requireFirebaseUser();
  if (!user) return NextResponse.json({ error: "Non authentifié" }, { status: 401 });

  const body = await req.json().catch(() => ({}));
  const content = String(body.content || body.message || "").trim();
  if (!content) return NextResponse.json({ error: "Message vide" }, { status: 400 });

  const recipient_id = body.recipient_id ? String(body.recipient_id) : null;
  const bien_id = body.bien_id ? String(body.bien_id) : null;
  const conversation_id =
    body.conversation_id
      ? String(body.conversation_id)
      : convId(user.uid, recipient_id, bien_id);

  let bienTitle = "";
  if (bien_id) {
    const bien = await getBien(bien_id);
    if (bien) bienTitle = String(bien.titre || "");
  }

  const now = new Date().toISOString();
  const row = await createDocument("messages", {
    content,
    sender_id: user.uid,
    sender_email: user.email,
    recipient_id,
    conversation_id,
    bien_id,
    bien_titre: bienTitle || null,
    created_at: now,
  });

  if (!row?.id) {
    return NextResponse.json({ error: "Envoi impossible" }, { status: 500 });
  }

  if (recipient_id && recipient_id !== user.uid) {
    await createNotification({
      user_id: recipient_id,
      title: bienTitle ? `Message — ${bienTitle}` : "Nouveau message",
      body: content.slice(0, 120),
      type: "message",
      link: bien_id
        ? `/dashboard/messages?peer=${user.uid}&bien_id=${bien_id}`
        : `/dashboard/messages?peer=${user.uid}`,
      meta: { bien_id, from: user.uid },
    });
  }

  return NextResponse.json({ ok: true, message: row });
}
