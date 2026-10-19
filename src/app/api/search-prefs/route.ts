import { NextRequest, NextResponse } from "next/server";
import { requireFirebaseUser } from "@/lib/firebase/require-user";
import { getSearchPrefs, saveSearchPrefs } from "@/lib/firebase/db";

export async function GET() {
  const user = await requireFirebaseUser();
  if (!user) return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  const prefs = await getSearchPrefs(user.uid);
  return NextResponse.json({ prefs });
}

export async function PUT(req: NextRequest) {
  const user = await requireFirebaseUser();
  if (!user) return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  const body = await req.json().catch(() => ({}));
  const prefs = {
    budget_min: body.budget_min != null ? Number(body.budget_min) : null,
    budget_max: body.budget_max != null ? Number(body.budget_max) : null,
    ville: body.ville ? String(body.ville) : "",
    quartier: body.quartier ? String(body.quartier) : "",
    transaction: body.transaction ? String(body.transaction) : "",
    type: body.type ? String(body.type) : "",
  };
  await saveSearchPrefs(user.uid, prefs);
  return NextResponse.json({ ok: true, prefs });
}
