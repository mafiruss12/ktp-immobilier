import { NextResponse } from "next/server";
import { requireFirebaseUser } from "@/lib/firebase/require-user";
import { listCollection } from "@/lib/firebase/db";

export async function GET() {
  const user = await requireFirebaseUser();
  if (!user) return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  const profiles = await listCollection("profiles", 200);
  const users = profiles.map((p) => ({
    id: String(p.id),
    full_name: p.full_name,
    email: p.email,
    role: p.role,
  }));
  return NextResponse.json({ users });
}
