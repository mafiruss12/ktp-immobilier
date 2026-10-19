import { NextRequest, NextResponse } from "next/server";
import { requireFirebaseUser } from "@/lib/firebase/require-user";
import { getBien, setDocument, deleteDocument, listCollection } from "@/lib/firebase/db";

const MIN_PHOTOS = 6;

function canManageBien(
  user: { uid: string; email: string; role: string },
  bien: Record<string, unknown>
) {
  if (user.role === "SUPER_ADMIN") return true;
  if (user.role === "AGENT" && (bien.agent_id === user.uid || bien.created_by === user.uid)) {
    return true;
  }
  if (user.role === "PROPRIETAIRE") {
    return (
      bien.owner_user_id === user.uid ||
      bien.created_by === user.uid ||
      bien.proprietaire_id === user.uid ||
      (user.email && String(bien.owner_email || "").toLowerCase() === user.email)
    );
  }
  return false;
}

export async function GET(
  _req: NextRequest,
  ctx: { params: Promise<{ id: string }> }
) {
  const { id } = await ctx.params;
  const bien = await getBien(id);
  if (!bien) return NextResponse.json({ error: "Introuvable" }, { status: 404 });
  const user = await requireFirebaseUser();
  if (String(bien.status) === "PUBLIE") {
    return NextResponse.json({ bien });
  }
  if (!user) return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  if (!canManageBien(user, bien as Record<string, unknown>) && user.role !== "SUPER_ADMIN") {
    return NextResponse.json({ error: "Accès refusé" }, { status: 403 });
  }
  return NextResponse.json({ bien });
}

export async function PATCH(
  req: NextRequest,
  ctx: { params: Promise<{ id: string }> }
) {
  const user = await requireFirebaseUser();
  if (!user) return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  const { id } = await ctx.params;
  const existing = await getBien(id);
  if (!existing) return NextResponse.json({ error: "Introuvable" }, { status: 404 });
  if (!canManageBien(user, existing as Record<string, unknown>)) {
    return NextResponse.json({ error: "Accès refusé" }, { status: 403 });
  }

  const body = await req.json().catch(() => ({}));
  const allowed = [
    "titre",
    "description",
    "prix",
    "type",
    "sous_type",
    "transaction",
    "adresse",
    "ville",
    "quartier",
    "village",
    "status",
    "latitude",
    "longitude",
    "proprietaire_id",
  ] as const;
  const patch: Record<string, unknown> = { updated_at: new Date().toISOString() };
  for (const k of allowed) {
    if (k in body) {
      if (k === "prix") patch[k] = Number(body[k]) || 0;
      else patch[k] = body[k];
    }
  }

  // Propriétaire ne publie pas directement
  if (user.role === "PROPRIETAIRE" && (body.status === "PUBLIE" || patch.status === "PUBLIE")) {
    patch.status = "EN_ATTENTE";
  }

  if (patch.status === "PUBLIE" || body.status === "PUBLIE") {
    if (user.role === "PROPRIETAIRE") {
      // already forced EN_ATTENTE
    } else {
      const media = (await listCollection("photos_biens", 200)).filter(
        (p) => String(p.bien_id) === id
      );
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
  }

  await setDocument("biens", id, patch, true);
  const bien = await getBien(id);
  return NextResponse.json({ ok: true, bien });
}

export async function DELETE(
  _req: NextRequest,
  ctx: { params: Promise<{ id: string }> }
) {
  const user = await requireFirebaseUser();
  if (!user) return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  const { id } = await ctx.params;
  const existing = await getBien(id);
  if (!existing) return NextResponse.json({ error: "Introuvable" }, { status: 404 });
  if (!canManageBien(user, existing as Record<string, unknown>)) {
    return NextResponse.json({ error: "Accès refusé" }, { status: 403 });
  }
  await deleteDocument("biens", id);
  return NextResponse.json({ ok: true });
}
