import { NextRequest, NextResponse } from "next/server";
import { requireFirebaseUser } from "@/lib/firebase/require-user";
import {
  listFavorites,
  addFavorite,
  removeFavorite,
  getBien,
  listBiens,
} from "@/lib/firebase/db";

export async function GET() {
  const user = await requireFirebaseUser();
  if (!user) return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  const favs = await listFavorites(user.uid);
  const all = await listBiens();
  const byId = Object.fromEntries(all.map((b) => [String(b.id), b]));
  const items = favs.map((f) => ({
    ...f,
    bien: byId[String(f.bien_id)] || null,
  }));
  return NextResponse.json({ favorites: items });
}

export async function POST(req: NextRequest) {
  const user = await requireFirebaseUser();
  if (!user) return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  const body = await req.json().catch(() => ({}));
  const bienId = String(body.bien_id || "").trim();
  if (!bienId) return NextResponse.json({ error: "bien_id requis" }, { status: 400 });
  const bien = await getBien(bienId);
  if (!bien) return NextResponse.json({ error: "Annonce introuvable" }, { status: 404 });
  await addFavorite(user.uid, bienId);
  return NextResponse.json({ ok: true });
}

export async function DELETE(req: NextRequest) {
  const user = await requireFirebaseUser();
  if (!user) return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  const bienId =
    req.nextUrl.searchParams.get("bien_id") ||
    String((await req.json().catch(() => ({}))).bien_id || "");
  if (!bienId) return NextResponse.json({ error: "bien_id requis" }, { status: 400 });
  await removeFavorite(user.uid, bienId);
  return NextResponse.json({ ok: true });
}
