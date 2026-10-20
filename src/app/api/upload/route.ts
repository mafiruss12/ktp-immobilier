import { NextRequest, NextResponse } from "next/server";
import { requireFirebaseUser } from "@/lib/firebase/require-user";
import { uploadToFirebaseStorage } from "@/lib/firebase/storage";
import { createDocument, setDocument, listCollection } from "@/lib/firebase/db";

export const runtime = "nodejs";

// Limites relevées pour photos terrain (téléphone)
const MAX_PHOTO = 25 * 1024 * 1024; // 25 Mo
const MAX_VIDEO = 150 * 1024 * 1024; // 150 Mo

export async function POST(req: NextRequest) {
  const user = await requireFirebaseUser();
  if (!user) return NextResponse.json({ error: "Non authentifié" }, { status: 401 });

  const form = await req.formData().catch(() => null);
  if (!form) return NextResponse.json({ error: "Formulaire invalide" }, { status: 400 });

  const file = form.get("file");
  const bienId = String(form.get("bien_id") || "").trim();
  let kind = String(form.get("kind") || "photo"); // photo | video | avatar
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "Fichier manquant" }, { status: 400 });
  }

  if (file.type.startsWith("video/")) kind = "video";
  else if (file.type.startsWith("image/")) kind = kind === "avatar" ? "avatar" : "photo";

  const max = kind === "video" ? MAX_VIDEO : MAX_PHOTO;
  if (file.size > max) {
    return NextResponse.json(
      {
        error:
          kind === "video"
            ? "Vidéo trop volumineuse (max 150 Mo). Compressez-la ou raccourcissez-la."
            : "Photo trop volumineuse (max 25 Mo).",
      },
      { status: 400 }
    );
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
    await setDocument(
      "profiles",
      user.uid,
      { avatar_url: up.url, updated_at: new Date().toISOString() },
      true
    );
    return NextResponse.json({ ok: true, url: up.url, kind: "avatar" });
  }

  if (bienId && (kind === "photo" || kind === "video")) {
    const existing = await listCollection("photos_biens", 200);
    const forBien = existing.filter((p) => String(p.bien_id) === bienId);
    const isFirstPhoto =
      kind === "photo" && !forBien.some((p) => String(p.type || "image") !== "video");
    const row = await createDocument("photos_biens", {
      bien_id: bienId,
      url: up.url,
      type: kind === "video" ? "video" : "image",
      is_cover: Boolean(isFirstPhoto),
      created_at: new Date().toISOString(),
      created_by: user.uid,
    });
    if (isFirstPhoto) {
      await setDocument(
        "biens",
        bienId,
        { cover_url: up.url, updated_at: new Date().toISOString() },
        true
      );
    }
    if (kind === "video") {
      await setDocument(
        "biens",
        bienId,
        { video_url: up.url, updated_at: new Date().toISOString() },
        true
      );
    }
    return NextResponse.json({ ok: true, url: up.url, photo: row, kind });
  }

  return NextResponse.json({ ok: true, url: up.url });
}
