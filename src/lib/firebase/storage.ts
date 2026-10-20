import { getGoogleAccessToken } from "./firestore";
import { firebaseWebConfig } from "./config";

/** Liste des noms de bucket possibles (Firebase a changé le format). */
function bucketCandidates(): string[] {
  const fromEnv =
    process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET ||
    process.env.FIREBASE_STORAGE_BUCKET ||
    firebaseWebConfig.storageBucket ||
    "";
  const pid = firebaseWebConfig.projectId || "ktp-immobilier";
  const list = [
    fromEnv,
    `${pid}.firebasestorage.app`,
    `${pid}.appspot.com`,
    `gs://${pid}.appspot.com`.replace("gs://", ""),
  ].filter(Boolean);
  return [...new Set(list)];
}

async function listProjectBuckets(token: string, projectId: string): Promise<string[]> {
  try {
    const res = await fetch(
      `https://storage.googleapis.com/storage/v1/b?project=${encodeURIComponent(projectId)}`,
      { headers: { Authorization: `Bearer ${token}` } }
    );
    if (!res.ok) return [];
    const data = (await res.json()) as { items?: { name?: string }[] };
    return (data.items || []).map((b) => String(b.name || "")).filter(Boolean);
  } catch {
    return [];
  }
}

async function createBucket(token: string, projectId: string, name: string): Promise<boolean> {
  try {
    const res = await fetch(
      `https://storage.googleapis.com/storage/v1/b?project=${encodeURIComponent(projectId)}`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name,
          location: "europe-west1",
          storageClass: "STANDARD",
          iamConfiguration: {
            uniformBucketLevelAccess: { enabled: true },
          },
        }),
      }
    );
    if (res.ok || res.status === 409) return true;
    const t = await res.text().catch(() => "");
    console.error("createBucket", res.status, t.slice(0, 300));
    return false;
  } catch (e) {
    console.error("createBucket", e);
    return false;
  }
}

let cachedBucket: string | null = null;

/** Résout un bucket existant, ou tente d'en créer un. */
export async function resolveStorageBucket(): Promise<string | { error: string }> {
  if (cachedBucket) return cachedBucket;
  const token = await getGoogleAccessToken();
  if (!token) return { error: "Service account Firebase indisponible." };
  const projectId = firebaseWebConfig.projectId || "ktp-immobilier";

  const existing = await listProjectBuckets(token, projectId);
  if (existing.length) {
    // Préférer un bucket firebase standard
    const preferred =
      existing.find((n) => n.includes(projectId) && n.includes("appspot")) ||
      existing.find((n) => n.includes(projectId)) ||
      existing[0];
    cachedBucket = preferred;
    return preferred;
  }

  for (const name of bucketCandidates()) {
    // Test existence
    const head = await fetch(
      `https://storage.googleapis.com/storage/v1/b/${encodeURIComponent(name)}`,
      { headers: { Authorization: `Bearer ${token}` } }
    );
    if (head.ok) {
      cachedBucket = name;
      return name;
    }
  }

  // Créer le bucket par défaut
  const toCreate = `${projectId}.appspot.com`;
  const ok = await createBucket(token, projectId, toCreate);
  if (ok) {
    cachedBucket = toCreate;
    return toCreate;
  }

  return {
    error:
      "Bucket Storage introuvable. Ouvrez Firebase Console → Storage → Commencer, puis redéployez. Projet: " +
      projectId,
  };
}

/** Upload binaire vers Firebase Storage, retourne URL publique. */
export async function uploadToFirebaseStorage(
  path: string,
  data: Buffer,
  contentType: string
): Promise<{ url: string; path: string } | { error: string }> {
  const token = await getGoogleAccessToken();
  if (!token) return { error: "Service account Firebase indisponible." };

  const resolved = await resolveStorageBucket();
  if (typeof resolved !== "string") return resolved;
  const bucket = resolved;

  const objectName = path.replace(/^\//, "");
  const uploadUrl =
    `https://storage.googleapis.com/upload/storage/v1/b/${encodeURIComponent(bucket)}/o` +
    `?uploadType=media&name=${encodeURIComponent(objectName)}`;
  const res = await fetch(uploadUrl, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": contentType || "application/octet-stream",
    },
    body: new Uint8Array(data),
  });
  if (!res.ok) {
    const txt = await res.text().catch(() => "");
    // Si bucket manquant malgré tout, message clair
    if (res.status === 404) {
      cachedBucket = null;
      return {
        error:
          "Bucket Storage absent (404). Activez Storage dans Firebase Console (Storage → Commencer), puis réessayez.",
      };
    }
    return { error: `Upload Storage échoué (${res.status}): ${txt.slice(0, 180)}` };
  }

  const publicUrl = `https://firebasestorage.googleapis.com/v0/b/${bucket}/o/${encodeURIComponent(objectName)}?alt=media`;

  // Lecture publique (best effort) — uniform bucket IAM
  try {
    await fetch(
      `https://storage.googleapis.com/storage/v1/b/${encodeURIComponent(bucket)}/o/${encodeURIComponent(objectName)}?fields=name`,
      { headers: { Authorization: `Bearer ${token}` } }
    );
    // IAM allUsers objectViewer on object via ACL only works if not uniform — try makePublic via firebasestorage token trick
    await fetch(
      `https://storage.googleapis.com/storage/v1/b/${encodeURIComponent(bucket)}/o/${encodeURIComponent(objectName)}`,
      {
        method: "PATCH",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ metadata: { firebaseStorageDownloadTokens: cryptoRandom() } }),
      }
    );
  } catch {
    /* ignore */
  }

  return { url: publicUrl, path: objectName };
}

function cryptoRandom() {
  return (
    Math.random().toString(36).slice(2) +
    Math.random().toString(36).slice(2) +
    Date.now().toString(36)
  );
}
