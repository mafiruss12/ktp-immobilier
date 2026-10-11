import { NextRequest, NextResponse } from "next/server";
import { requireFirebaseUser } from "@/lib/firebase/require-user";
import { getDocument, setDocument, deleteDocument } from "@/lib/firebase/db";

export async function PATCH(
  req: NextRequest,
  ctx: { params: Promise<{ id: string }> }
) {
  const user = await requireFirebaseUser();
  if (!user) return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  const { id } = await ctx.params;
  const existing = await getDocument("proprietaires", id);
  if (!existing) return NextResponse.json({ error: "Introuvable" }, { status: 404 });
  const body = await req.json().catch(() => ({}));
  const allowed = [
    "nom", "prenoms", "telephone", "whatsapp", "adresse",
    "notes_internes", "niveau_fiabilite",
  ] as const;
  const patch: Record<string, unknown> = { updated_at: new Date().toISOString() };
  for (const k of allowed) {
    if (k in body) patch[k] = body[k];
  }
  await setDocument("proprietaires", id, patch, true);
  const proprietaire = await getDocument("proprietaires", id);
  return NextResponse.json({ ok: true, proprietaire });
}

export async function DELETE(
  _req: NextRequest,
  ctx: { params: Promise<{ id: string }> }
) {
  const user = await requireFirebaseUser();
  if (!user) return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  const { id } = await ctx.params;
  await deleteDocument("proprietaires", id);
  return NextResponse.json({ ok: true });
}
