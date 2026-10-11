import { NextResponse } from "next/server";
import { requireFirebaseRole } from "@/lib/firebase/require-user";
import { listCollection } from "@/lib/firebase/db";

export async function GET() {
  const r = await requireFirebaseRole(["SUPER_ADMIN"]);
  if (r.error || !r.user) return NextResponse.json({ error: r.error }, { status: r.status });
  const collections = ["profiles", "biens", "proprietaires", "visites", "messages", "notifications"];
  const data: Record<string, unknown[]> = {};
  for (const c of collections) data[c] = await listCollection(c, 500);
  return NextResponse.json({ ok: true, backend: "firebase", data });
}
