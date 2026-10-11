import { NextResponse } from "next/server";
import { requireFirebaseRole } from "@/lib/firebase/require-user";
import { listCollection } from "@/lib/firebase/db";

export async function GET() {
  const r = await requireFirebaseRole(["SUPER_ADMIN"]);
  if (r.error || !r.user) return NextResponse.json({ error: r.error }, { status: r.status });
  const users = await listCollection("profiles", 200);
  return NextResponse.json({ users });
}
