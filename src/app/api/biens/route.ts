import { NextRequest, NextResponse } from "next/server";
import { requireFirebaseUser } from "@/lib/firebase/require-user";
import { createDocument, listBiens, userOwnsBien } from "@/lib/firebase/db";

const CAN_CREATE = ["SUPER_ADMIN", "AGENT", "PROPRIETAIRE"];

export async function GET() {
  const user = await requireFirebaseUser();
  if (!user) return NextResponse.json({ error: "Non authentifié" }, { status: 401 });

  let biens = await listBiens();

  if (user.role === "SUPER_ADMIN") {
    // admin : tout (gestion plateforme)
  } else if (user.role === "PROPRIETAIRE") {
    // UNIQUEMENT ses biens — jamais ceux d’un autre ni les orphelins sans owner
    biens = biens.filter((b) => userOwnsBien(b as Record<string, unknown>, user.uid, user.email));
  } else if (user.role === "AGENT") {
    biens = biens.filter(
      (b) =>
        String(b.agent_id || "") === user.uid ||
        userOwnsBien(b as Record<string, unknown>, user.uid, user.email)
    );
  } else {
    // CLIENT / INVESTISSEUR : pas la liste de gestion — annonces publiques seulement
    biens = biens.filter((b) => String(b.status) === "PUBLIE");
  }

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

  let status = String(body.status || "BROUILLON");
  // Phase 3 : publication directe autorisée (pas de validation admin obligatoire)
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
    pieces: body.pieces != null && body.pieces !== "" ? Number(body.pieces) : null,
    surface: body.surface != null && body.surface !== "" ? Number(body.surface) : null,
    status,
    // Appartenance explicite — jamais transférée automatiquement
    owner_user_id: user.uid,
    owner_email: user.email,
    created_by: user.uid,
    proprietaire_id: user.role === "PROPRIETAIRE" ? user.uid : body.proprietaire_id || null,
    agent_id:
      user.role === "AGENT" || user.role === "SUPER_ADMIN"
        ? user.uid
        : body.agent_id || null,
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
