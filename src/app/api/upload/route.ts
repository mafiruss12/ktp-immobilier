import { NextRequest, NextResponse } from "next/server";
import { requireFirebaseUser } from "@/lib/firebase/require-user";
import { uploadToFirebaseStorage } from "@/lib/firebase/storage";
import { createDocument, setDocument } from "@/lib/firebase/db";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  const user = await requireFirebaseUser();
  if (!user) return NextResponse.json({ error: "Non authentifié" }, { status: 401 });

  const form = await req.formData().catch(() => null);
  if (!form) return NextResponse.json({ error: "Formulaire invalide" }, { status: 400 });

  const file = form.get("file");
  const bienId = String(form.get("bien_id") || "").trim();
  const kind = String(form.get("kind") || "photo"); // photo | video | avatar
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "Fichier manquant" }, { status: 400 });
  }
  if (file.size > 15 * 1024 * 1024) {
    return NextResponse.json({ error: "Fichier trop volumineux (max 15 Mo)" }, { status: 400 });
  }

  const buf = Buffer.from(await file.arrayBuffer());
  const ext = (file.name.split(".").pop() || "bin").toLowerCase().replace(/[^a-z0-9]/g, "");
  const contentType = file.type || "application/octet-stream";
  const folder =
    kind === "avatar"
      ? `avatars/${user.uid}`
      : bienId
        ? `biens/${bienId}`
        : `uploads/${user.uid}`;
  const path = `${folder}/${Date.now()}_${Math.random().toString(36).slice(2, 8)}.${ext || "bin"}`;

  const up = await uploadToFirebaseStorage(path, buf, contentType);
  if ("error" in up) return NextResponse.json({ error: up.error }, { status: 500 });

  if (kind === "avatar") {
    await setDocument("profiles", user.uid, { avatar_url: up.url, updated_at: new Date().toISOString() }, true);
    return NextResponse.json({ ok: true, url: up.url, kind: "avatar" });
  }

  if (bienId && (kind === "photo" || kind === "video")) {
    const row = await createDocument("photos_biens", {
      bien_id: bienId,
      url: up.url,
      type: kind === "video" ? "video" : "image",
      is_cover: false,
      created_at: new Date().toISOString(),
      created_by: user.uid,
    });
    return NextResponse.json({ ok: true, url: up.url, photo: row });
  }

  return NextResponse.json({ ok: true, url: up.url });
}
