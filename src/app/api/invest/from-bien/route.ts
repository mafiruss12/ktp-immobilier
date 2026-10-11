import { NextRequest, NextResponse } from "next/server";
import { requireFirebaseRole } from "@/lib/firebase/require-user";
import { getBien, createDocument } from "@/lib/firebase/db";

export async function POST(req: NextRequest) {
  const r = await requireFirebaseRole(["SUPER_ADMIN"]);
  if (r.error || !r.user) return NextResponse.json({ error: r.error }, { status: r.status });
  const body = await req.json().catch(() => ({}));
  const bien = body.bien_id ? await getBien(String(body.bien_id)) : null;
  const projet = await createDocument("projets_invest", {
    titre: bien?.titre || body.titre || "Projet",
    status: "BROUILLON",
    bien_id: body.bien_id || null,
    created_at: new Date().toISOString(),
  });
  return NextResponse.json({ ok: true, projet });
}
