import { getGoogleAccessToken } from "./firestore";
import { firebaseWebConfig } from "./config";

function bucketName() {
  return (
    process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET ||
    firebaseWebConfig.storageBucket ||
    `${firebaseWebConfig.projectId || "ktp-immobilier"}.appspot.com`
  );
}

/** Upload binaire vers Firebase Storage, retourne URL publique (si règles le permettent) ou URL médiatisée. */
export async function uploadToFirebaseStorage(
  path: string,
  data: Buffer,
  contentType: string
): Promise<{ url: string; path: string } | { error: string }> {
  const token = await getGoogleAccessToken();
  if (!token) return { error: "Service account Firebase indisponible." };
  const bucket = bucketName();
  const objectName = path.replace(/^\//, "");
  const uploadUrl =
    `https://storage.googleapis.com/upload/storage/v1/b/${encodeURIComponent(bucket)}/o` +
    `?uploadType=media&name=${encodeURIComponent(objectName)}`;
  const res = await fetch(uploadUrl, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": contentType,
    },
    body: new Uint8Array(data),
  });
  if (!res.ok) {
    const txt = await res.text().catch(() => "");
    return { error: `Upload Storage échoué (${res.status}): ${txt.slice(0, 200)}` };
  }
  // URL publique classique Firebase
  const publicUrl = `https://firebasestorage.googleapis.com/v0/b/${bucket}/o/${encodeURIComponent(objectName)}?alt=media`;
  // Rendre l'objet public en lecture (best effort)
  try {
    await fetch(
      `https://storage.googleapis.com/storage/v1/b/${encodeURIComponent(bucket)}/o/${encodeURIComponent(objectName)}/acl`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ entity: "allUsers", role: "READER" }),
      }
    );
  } catch {
    /* ignore */
  }
  return { url: publicUrl, path: objectName };
}
