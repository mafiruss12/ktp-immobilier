import { NextResponse } from "next/server";
import { requireFirebaseUser } from "@/lib/firebase/require-user";
import { listCollection } from "@/lib/firebase/db";

export async function GET() {
  const user = await requireFirebaseUser();
  if (!user) return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  const profiles = await listCollection("profiles", 100);
  const users = profiles.map((p) => ({
    id: String(p.id),
    email: p.email ? String(p.email) : undefined,
    full_name: p.full_name ? String(p.full_name) : undefined,
    role: p.role ? String(p.role) : undefined,
  }));
  return NextResponse.json({ users, profiles: users });
}
