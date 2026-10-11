import { NextRequest, NextResponse } from "next/server";
import { requireFirebaseUser } from "@/lib/firebase/require-user";

export async function POST(req: NextRequest) {
  const user = await requireFirebaseUser();
  if (!user) return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  const body = await req.json().catch(() => ({}));
  const titre = String(body.titre || "Bien immobilier");
  const adresse = String(body.adresse || "");
  const text = `${titre} situé à ${adresse}. Logement soigné, idéal pour habitation. Contactez KTP Immobilier pour une visite.`;
  return NextResponse.json({ ok: true, annonce: text });
}
