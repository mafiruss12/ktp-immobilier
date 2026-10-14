import { NextRequest, NextResponse } from "next/server";
import { requireFirebaseUser } from "@/lib/firebase/require-user";
import { createDocument, listProprietaires } from "@/lib/firebase/db";

export async function GET() {
  const user = await requireFirebaseUser();
  if (!user) return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  return NextResponse.json({ proprietaires: await listProprietaires() });
}

export async function POST(req: NextRequest) {
  const user = await requireFirebaseUser();
  if (!user) return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  if (!["SUPER_ADMIN", "AGENT"].includes(user.role)) {
    return NextResponse.json({ error: "Accès refusé" }, { status: 403 });
  }
  const body = await req.json().catch(() => ({}));
  const nom = String(body.nom || "").trim();
  const telephone = String(body.telephone || "").trim();
  if (!nom || !telephone) {
    return NextResponse.json({ error: "Nom et téléphone requis" }, { status: 400 });
  }
  const now = new Date().toISOString();
  const row = await createDocument("proprietaires", {
    nom,
    prenoms: String(body.prenoms || "").trim() || null,
    telephone,
    whatsapp: String(body.whatsapp || telephone).trim() || null,
    adresse: String(body.adresse || "").trim() || null,
    notes_internes: String(body.notes_internes || "").trim() || null,
    niveau_fiabilite: body.niveau_fiabilite || "MOYEN",
    created_by: user.uid,
    assigned_agent_id: user.uid,
    created_at: now,
    updated_at: now,
  });
  if (!row?.id) {
    return NextResponse.json({ error: "Écriture Firebase impossible" }, { status: 500 });
  }
  return NextResponse.json({ ok: true, proprietaire: row, id: row.id });
}
