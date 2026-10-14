import { NextRequest, NextResponse } from "next/server";
import { requireFirebaseUser } from "@/lib/firebase/require-user";
import { createDocument, listBiens } from "@/lib/firebase/db";

export async function GET() {
  const user = await requireFirebaseUser();
  if (!user) return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  const biens = await listBiens();
  return NextResponse.json({ biens });
}

export async function POST(req: NextRequest) {
  const user = await requireFirebaseUser();
  if (!user) return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  if (!["SUPER_ADMIN", "AGENT"].includes(user.role)) {
    return NextResponse.json({ error: "Accès refusé" }, { status: 403 });
  }
  const body = await req.json().catch(() => ({}));
  const now = new Date().toISOString();
  const row = await createDocument("biens", {
    titre: String(body.titre || "Sans titre"),
    description: body.description || null,
    prix: Number(body.prix) || 0,
    type: body.type || "MAISON",
    sous_type: body.sous_type || null,
    transaction: body.transaction || "LOCATION",
    adresse: String(body.adresse || ""),
    status: body.status || "BROUILLON",
    agent_id: user.uid,
    proprietaire_id: body.proprietaire_id || null,
    latitude: body.latitude ?? null,
    longitude: body.longitude ?? null,
    published_at: body.status === "PUBLIE" ? now : null,
    created_at: now,
    updated_at: now,
  });
  if (!row || !row.id) {
    return NextResponse.json(
      { error: "Écriture Firebase impossible. Vérifiez FIREBASE_SERVICE_ACCOUNT_JSON." },
      { status: 500 }
    );
  }
  return NextResponse.json({ ok: true, id: row.id, bien: row });
}
