import { NextResponse } from "next/server";
import { requireFirebaseUser } from "@/lib/firebase/require-user";
import { listCollection } from "@/lib/firebase/db";

export async function GET() {
  const user = await requireFirebaseUser();
  if (!user) return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  const all = await listCollection("notifications", 100);
  const mine = all.filter((n) => !n.user_id || n.user_id === user.uid);
  return NextResponse.json({ notifications: mine });
}
