import { NextRequest, NextResponse } from "next/server";
import { requireFirebaseUser } from "@/lib/firebase/require-user";
import { uploadToFirebaseStorage } from "@/lib/firebase/storage";
import { createDocument, setDocument, listCollection } from "@/lib/firebase/db";

export const runtime = "nodejs";

const MAX_PHOTO = 25 * 1024 * 1024;
const MAX_VIDEO = 150 * 1024 * 1024;
/** Taille max data-URL en secours Firestore (~700 Ko pour rester sous la limite doc). */
const MAX_FALLBACK_BYTES = 700 * 1024;

async function saveMediaRow(
  userUid: string,
  bienId: string,
  kind: string,
  url: string
) {
  const existing = await listCollection("photos_biens", 300);
  const forBien = existing.filter((p) => String(p.bien_id) === bienId);
  const isFirstPhoto =
    kind === "photo" && !forBien.some((p) => String(p.type || "image") !== "video");
  const row = await createDocument("photos_biens", {
    bien_id: bienId,
    url,
    type: kind === "video" ? "video" : "image",
    is_cover: Boolean(isFirstPhoto),
    created_at: new Date().toISOString(),
    created_by: userUid,
  });
  if (isFirstPhoto) {
    await setDocument(
      "biens",
      bienId,
      { cover_url: url, updated_at: new Date().toISOString() },
      true
    );
  }
  if (kind === "video") {
    await setDocument(
      "biens",
      bienId,
      { video_url: url, updated_at: new Date().toISOString() },
      true
    );
  }
  return row;
}

export async function POST(req: NextRequest) {
  const user = await requireFirebaseUser();
  if (!user) return NextResponse.json({ error: "Non authentifié" }, { status: 401 });

  const contentTypeHeader = req.headers.get("content-type") || "";

  // --- Mode JSON : image déjà compressée en base64 (secours sans bucket Storage) ---
  if (contentTypeHeader.includes("application/json")) {
    const body = await req.json().catch(() => ({}));
    const bienId = String(body.bien_id || "").trim();
    const dataUrl = String(body.data_url || body.dataUrl || "");
    const kind = String(body.kind || "photo");
    if (!bienId) return NextResponse.json({ error: "bien_id requis" }, { status: 400 });
    if (!dataUrl.startsWith("data:image/")) {
      return NextResponse.json(
        { error: "Image base64 invalide (data:image/... attendu)" },
        { status: 400 }
      );
    }
    if (dataUrl.length > MAX_FALLBACK_BYTES * 1.4) {
      return NextResponse.json(
        { error: "Image trop lourde après compression. Réessayez une photo plus légère." },
        { status: 400 }
      );
    }
    // Essayer d'abord Storage si possible (décoder base64)
    try {
      const m = dataUrl.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
      if (m) {
        const buf = Buffer.from(m[2], "base64");
        const ext = m[1].includes("png") ? "png" : m[1].includes("webp") ? "webp" : "jpg";
        const path = `biens/${bienId}/${Date.now()}_${Math.random().toString(36).slice(2, 8)}.${ext}`;
        const up = await uploadToFirebaseStorage(path, buf, m[1]);
        if (!("error" in up)) {
          const row = await saveMediaRow(user.uid, bienId, "photo", up.url);
          return NextResponse.json({ ok: true, url: up.url, photo: row, kind: "photo", storage: "firebase" });
        }
      }
    } catch {
      /* fallback data url */
    }
    const row = await saveMediaRow(user.uid, bienId, "photo", dataUrl);
    return NextResponse.json({
      ok: true,
      url: dataUrl.slice(0, 80) + "…",
      photo: { ...row, url: dataUrl },
      kind: "photo",
      storage: "inline",
    });
  }

  const form = await req.formData().catch(() => null);
  if (!form) return NextResponse.json({ error: "Formulaire invalide" }, { status: 400 });

  const file = form.get("file");
  const bienId = String(form.get("bien_id") || "").trim();
  let kind = String(form.get("kind") || "photo");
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
            ? "Vidéo trop volumineuse (max 150 Mo)."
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

  // Secours photos : data-URL si Storage indisponible
  if ("error" in up) {
    if (kind === "photo" || (kind !== "video" && file.type.startsWith("image/"))) {
      // Réduire côté serveur si trop gros pour Firestore
      let dataUrl: string;
      if (buf.length <= MAX_FALLBACK_BYTES) {
        dataUrl = `data:${contentType};base64,${buf.toString("base64")}`;
      } else {
        // Trop gros sans compression client — demander compression
        return NextResponse.json(
          {
            error:
              "Storage Firebase non activé et photo trop lourde pour le secours. Activez Storage (Console Firebase) OU l’app va compresser automatiquement — réessayez.",
            code: "STORAGE_MISSING",
            need_compress: true,
          },
          { status: 503 }
        );
      }
      if (kind === "avatar") {
        await setDocument(
          "profiles",
          user.uid,
          { avatar_url: dataUrl, updated_at: new Date().toISOString() },
          true
        );
        return NextResponse.json({ ok: true, url: dataUrl, kind: "avatar", storage: "inline" });
      }
      if (bienId) {
        const row = await saveMediaRow(user.uid, bienId, "photo", dataUrl);
        return NextResponse.json({
          ok: true,
          url: dataUrl,
          photo: row,
          kind: "photo",
          storage: "inline",
          warning: "Photo enregistrée en mode secours (activez Firebase Storage pour les gros fichiers et vidéos).",
        });
      }
    }
    if (kind === "video") {
      return NextResponse.json(
        {
          error:
            "Les vidéos nécessitent Firebase Storage. Console → projet ktp-immobilier → Storage → Commencer.",
          code: "STORAGE_MISSING",
        },
        { status: 503 }
      );
    }
    return NextResponse.json({ error: up.error }, { status: 500 });
  }

  if (kind === "avatar") {
    await setDocument(
      "profiles",
      user.uid,
      { avatar_url: up.url, updated_at: new Date().toISOString() },
      true
    );
    return NextResponse.json({ ok: true, url: up.url, kind: "avatar", storage: "firebase" });
  }

  if (bienId && (kind === "photo" || kind === "video")) {
    const row = await saveMediaRow(user.uid, bienId, kind, up.url);
    return NextResponse.json({ ok: true, url: up.url, photo: row, kind, storage: "firebase" });
  }

  return NextResponse.json({ ok: true, url: up.url, storage: "firebase" });
}
