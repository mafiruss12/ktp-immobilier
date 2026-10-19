import { NextRequest, NextResponse } from "next/server";
import { requireFirebaseUser } from "@/lib/firebase/require-user";
import {
  createDocument,
  setDocument,
  deleteDocument,
  listVisites,
  listVisitesForOwner,
  getBien,
  createNotification,
} from "@/lib/firebase/db";

export async function GET() {
  const user = await requireFirebaseUser();
  if (!user) return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  let visites;
  if (user.role === "CLIENT" || user.role === "INVESTISSEUR") {
    visites = await listVisites({ clientId: user.uid });
  } else if (user.role === "PROPRIETAIRE") {
    visites = await listVisitesForOwner(user.uid, user.email);
  } else if (user.role === "AGENT") {
    visites = await listVisites({ agentId: user.uid });
  } else {
    visites = await listVisites();
  }
  return NextResponse.json({ visites });
}

export async function POST(req: NextRequest) {
  const user = await requireFirebaseUser();
  if (!user) return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  const body = await req.json().catch(() => ({}));
  const bien_id = String(body.bien_id || "").trim();
  if (!bien_id) return NextResponse.json({ error: "Bien requis" }, { status: 400 });
  const bien = await getBien(bien_id);
  if (!bien) return NextResponse.json({ error: "Annonce introuvable" }, { status: 404 });

  const now = new Date().toISOString();
  const row = await createDocument("visites", {
    bien_id,
    client_id: body.client_id || user.uid,
    agent_id: body.agent_id || (["AGENT", "SUPER_ADMIN"].includes(user.role) ? user.uid : null),
    status: body.status || "DEMANDE",
    date_souhaitee: body.date_souhaitee || null,
    notes_client: body.notes_client || body.notes || null,
    created_at: now,
    updated_at: now,
  });
  if (!row?.id) {
    return NextResponse.json({ error: "Création visite impossible" }, { status: 500 });
  }

  // Phase B : alerte propriétaire / agent
  const ownerId = String(bien.owner_user_id || bien.created_by || bien.proprietaire_id || "");
  const agentId = String(bien.agent_id || "");
  const titre = String(bien.titre || "votre annonce");
  for (const target of [ownerId, agentId]) {
    if (target && target !== user.uid) {
      await createNotification({
        user_id: target,
        title: "Nouvelle demande de visite",
        body: `Demande sur « ${titre} »`,
        type: "visite",
        link: "/dashboard/visites",
        meta: { bien_id, visite_id: row.id },
      });
    }
  }

  return NextResponse.json({ ok: true, visite: row });
}

export async function PATCH(req: NextRequest) {
  const user = await requireFirebaseUser();
  if (!user) return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  const body = await req.json().catch(() => ({}));
  const id = String(body.id || "");
  if (!id) return NextResponse.json({ error: "id requis" }, { status: 400 });
  const patch: Record<string, unknown> = { updated_at: new Date().toISOString() };
  for (const k of ["status", "date_confirmee", "date_souhaitee", "notes_client", "agent_id"]) {
    if (k in body) patch[k] = body[k];
  }
  const saved = await setDocument("visites", id, patch, true);
  if (!saved) return NextResponse.json({ error: "Mise à jour impossible" }, { status: 500 });

  // Notifier le client si statut change
  if (body.status && body.client_id) {
    await createNotification({
      user_id: String(body.client_id),
      title: "Mise à jour de votre visite",
      body: `Statut : ${body.status}`,
      type: "visite",
      link: "/dashboard/visites",
    });
  }

  return NextResponse.json({ ok: true });
}

export async function DELETE(req: NextRequest) {
  const user = await requireFirebaseUser();
  if (!user) return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  if (!["SUPER_ADMIN", "AGENT"].includes(user.role)) {
    return NextResponse.json({ error: "Accès refusé" }, { status: 403 });
  }
  const body = await req.json().catch(() => ({}));
  const id = String(body.id || "");
  if (!id) return NextResponse.json({ error: "id requis" }, { status: 400 });
  const ok = await deleteDocument("visites", id);
  if (!ok) return NextResponse.json({ error: "Suppression impossible" }, { status: 500 });
  return NextResponse.json({ ok: true });
}
