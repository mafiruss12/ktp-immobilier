import { NextRequest, NextResponse } from "next/server";
import { requireFirebaseUser } from "@/lib/firebase/require-user";
import { getDocument, setDocument } from "@/lib/firebase/db";

export async function GET() {
  const doc = await getDocument("system_settings", "social_links");
  return NextResponse.json({ links: doc || {} });
}

export async function POST(req: NextRequest) {
  const user = await requireFirebaseUser();
  if (!user) return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  if (user.role !== "SUPER_ADMIN" && user.role !== "AGENT") {
    return NextResponse.json({ error: "Accès refusé" }, { status: 403 });
  }
  const body = await req.json().catch(() => ({}));
  await setDocument(
    "system_settings",
    "social_links",
    {
      facebook: String(body.facebook || ""),
      instagram: String(body.instagram || ""),
      whatsapp: String(body.whatsapp || ""),
      tiktok: String(body.tiktok || ""),
      updated_at: new Date().toISOString(),
      updated_by: user.uid,
    },
    true
  );
  return NextResponse.json({ ok: true });
}
