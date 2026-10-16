import { NextRequest, NextResponse } from "next/server";
import { requireFirebaseUser } from "@/lib/firebase/require-user";
import { getBien, setDocument, deleteDocument, listCollection } from "@/lib/firebase/db";

const MIN_PHOTOS = 6;

export async function GET(
  _req: NextRequest,
  ctx: { params: Promise<{ id: string }> }
) {
  const { id } = await ctx.params;
  const bien = await getBien(id);
  if (!bien) return NextResponse.json({ error: "Introuvable" }, { status: 404 });
  const user = await requireFirebaseUser();
  // Public: annonces publiées visibles sans login (fiche + assistant visite)
  if (String(bien.status) === "PUBLIE") {
    return NextResponse.json({ bien });
  }
  if (!user) return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  return NextResponse.json({ bien });
}

export async function PATCH(
  req: NextRequest,
  ctx: { params: Promise<{ id: string }> }
) {
  const user = await requireFirebaseUser();
  if (!user) return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  if (!["SUPER_ADMIN", "AGENT"].includes(user.role)) {
    return NextResponse.json({ error: "Accès refusé" }, { status: 403 });
  }
  const { id } = await ctx.params;
  const existing = await getBien(id);
  if (!existing) return NextResponse.json({ error: "Introuvable" }, { status: 404 });
  const body = await req.json().catch(() => ({}));
  const allowed = [
    "titre", "description", "prix", "type", "sous_type", "transaction",
    "adresse", "status", "latitude", "longitude", "proprietaire_id",
  ] as const;
  const patch: Record<string, unknown> = { updated_at: new Date().toISOString() };
  for (const k of allowed) {
    if (k in body) {
      if (k === "prix") patch[k] = Number(body[k]) || 0;
      else patch[k] = body[k];
    }
  }
  if (body.status === "PUBLIE" || patch.status === "PUBLIE") {
    const media = (await listCollection("photos_biens", 200)).filter((p) => String(p.bien_id) === id);
    const images = media.filter((p) => String(p.type || "image") !== "video");
    const videos = media.filter((p) => String(p.type) === "video");
    if (images.length < MIN_PHOTOS || videos.length < 1) {
      return NextResponse.json(
        {
          error: `Publication refusée : minimum ${MIN_PHOTOS} photos et 1 vidéo requises (actuellement ${images.length} photo(s), ${videos.length} vidéo(s)).`,
        },
        { status: 400 }
      );
    }
    if (!existing.published_at) {
      patch.published_at = new Date().toISOString();
    }
  }
  const saved = await setDocument("biens", id, patch, true);
  if (!saved) {
    return NextResponse.json(
      { error: "Modification non enregistrée (Firebase)." },
      { status: 500 }
    );
  }
  const bien = await getBien(id);
  return NextResponse.json({ ok: true, bien });
}

export async function DELETE(
  _req: NextRequest,
  ctx: { params: Promise<{ id: string }> }
) {
  const user = await requireFirebaseUser();
  if (!user) return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  if (user.role !== "SUPER_ADMIN" && user.role !== "AGENT") {
    return NextResponse.json({ error: "Accès refusé" }, { status: 403 });
  }
  const { id } = await ctx.params;
  const ok = await deleteDocument("biens", id);
  if (!ok) {
    return NextResponse.json({ error: "Suppression impossible" }, { status: 500 });
  }
  return NextResponse.json({ ok: true });
}
