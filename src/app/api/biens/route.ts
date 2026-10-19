import { NextRequest, NextResponse } from "next/server";
import { requireFirebaseUser } from "@/lib/firebase/require-user";
import { createDocument, listBiens } from "@/lib/firebase/db";

const CAN_CREATE = ["SUPER_ADMIN", "AGENT", "PROPRIETAIRE"];

function ownsBien(b: Record<string, unknown>, uid: string, email: string) {
  return (
    b.owner_user_id === uid ||
    b.created_by === uid ||
    b.proprietaire_id === uid ||
    b.agent_id === uid ||
    (email && String(b.owner_email || "").toLowerCase() === email)
  );
}

export async function GET() {
  const user = await requireFirebaseUser();
  if (!user) return NextResponse.json({ error: "Non authentifié" }, { status: 401 });

  let biens = await listBiens();
  if (user.role === "PROPRIETAIRE") {
    biens = biens.filter((b) => ownsBien(b as Record<string, unknown>, user.uid, user.email));
  } else if (user.role === "AGENT") {
    biens = biens.filter(
      (b) => b.agent_id === user.uid || ownsBien(b as Record<string, unknown>, user.uid, user.email)
    );
  } else if (user.role === "CLIENT" || user.role === "INVESTISSEUR") {
    // lecture limitée : seulement publiés (ou rien de privé)
    biens = biens.filter((b) => String(b.status) === "PUBLIE");
  }
  // SUPER_ADMIN : tout

  return NextResponse.json({ biens });
}

export async function POST(req: NextRequest) {
  const user = await requireFirebaseUser();
  if (!user) return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  if (!CAN_CREATE.includes(user.role)) {
    return NextResponse.json(
      { error: "Accès refusé. Seuls les propriétaires, agents et admins peuvent créer un bien." },
      { status: 403 }
    );
  }

  const body = await req.json().catch(() => ({}));
  const now = new Date().toISOString();
  const titre = String(body.titre || "").trim();
  if (!titre) {
    return NextResponse.json({ error: "Le titre est obligatoire." }, { status: 400 });
  }

  // Propriétaire : statut max EN_ATTENTE (validation admin) sauf admin/agent
  let status = String(body.status || "BROUILLON");
  if (user.role === "PROPRIETAIRE" && status === "PUBLIE") {
    status = "EN_ATTENTE";
  }
  if (!["BROUILLON", "EN_ATTENTE", "PUBLIE"].includes(status)) {
    status = "BROUILLON";
  }

  const payload: Record<string, unknown> = {
    titre,
    description: body.description ? String(body.description) : null,
    prix: Number(body.prix) || 0,
    type: body.type || "MAISON",
    sous_type: body.sous_type || null,
    transaction: body.transaction || "LOCATION",
    adresse: String(body.adresse || ""),
    ville: body.ville ? String(body.ville) : null,
    quartier: body.quartier ? String(body.quartier) : null,
    village: body.village ? String(body.village) : null,
    status,
    agent_id: user.role === "AGENT" || user.role === "SUPER_ADMIN" ? user.uid : body.agent_id || null,
    proprietaire_id: user.role === "PROPRIETAIRE" ? user.uid : body.proprietaire_id || null,
    owner_user_id: user.uid,
    owner_email: user.email,
    created_by: user.uid,
    latitude: body.latitude ?? null,
    longitude: body.longitude ?? null,
    published_at: status === "PUBLIE" ? now : null,
    created_at: now,
    updated_at: now,
  };

  const row = await createDocument("biens", payload);
  if (!row || !row.id) {
    return NextResponse.json(
      { error: "Écriture Firebase impossible. Vérifiez FIREBASE_SERVICE_ACCOUNT_JSON." },
      { status: 500 }
    );
  }
  return NextResponse.json({ ok: true, id: row.id, bien: row });
}
