import { NextRequest, NextResponse } from "next/server";
import { requireFirebaseUser } from "@/lib/firebase/require-user";
import { getBien, setDocument, createDocument, listCollection } from "@/lib/firebase/db";

export async function GET(
  _req: NextRequest,
  ctx: { params: Promise<{ id: string }> }
) {
  const user = await requireFirebaseUser();
  if (!user) return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  const { id } = await ctx.params;
  const all = await listCollection("photos_biens", 200);
  const photos = all.filter((p) => String(p.bien_id) === id);
  return NextResponse.json({ photos });
}

export async function POST(
  req: NextRequest,
  ctx: { params: Promise<{ id: string }> }
) {
  const user = await requireFirebaseUser();
  if (!user) return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  const { id } = await ctx.params;
  const bien = await getBien(id);
  if (!bien) return NextResponse.json({ error: "Bien introuvable" }, { status: 404 });
  const body = await req.json().catch(() => ({}));
  const url = String(body.url || "").trim();
  if (!url) return NextResponse.json({ error: "URL image requise" }, { status: 400 });
  const row = await createDocument("photos_biens", {
    bien_id: id,
    url,
    type: body.type === "video" ? "video" : "image",
    is_cover: Boolean(body.is_cover),
    ordre: Number(body.ordre) || 0,
    created_at: new Date().toISOString(),
  });
  // mirror cover on bien
  if (body.is_cover) {
    await setDocument("biens", id, { cover_url: url, updated_at: new Date().toISOString() }, true);
  }
  return NextResponse.json({ ok: true, photo: row });
}

export async function DELETE(
  req: NextRequest,
  ctx: { params: Promise<{ id: string }> }
) {
  const user = await requireFirebaseUser();
  if (!user) return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  const body = await req.json().catch(() => ({}));
  const photoId = String(body.photo_id || "");
  if (!photoId) return NextResponse.json({ error: "photo_id requis" }, { status: 400 });
  const { deleteDocument } = await import("@/lib/firebase/db");
  await deleteDocument("photos_biens", photoId);
  return NextResponse.json({ ok: true });
}
