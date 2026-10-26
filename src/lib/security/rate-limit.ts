/**
 * Rate limit hybride :
 * 1) mémoire (rapide, par instance serverless)
 * 2) Firestore `_rate_limits` si service account dispo (partagé entre instances)
 */

import { getDocument, setDocument } from "@/lib/firebase/firestore";

const hits = new Map<string, { n: number; t: number }>();

function memoryAllow(key: string, limit: number, windowMs: number): boolean {
  const now = Date.now();
  const cur = hits.get(key);
  if (!cur || now - cur.t > windowMs) {
    hits.set(key, { n: 1, t: now });
    // évite fuite mémoire
    if (hits.size > 5000) {
      for (const [k, v] of hits) {
        if (now - v.t > windowMs) hits.delete(k);
      }
    }
    return true;
  }
  if (cur.n >= limit) return false;
  cur.n += 1;
  return true;
}

/** Sync (mémoire seule) — rétrocompat */
export function rateLimit(key: string, limit = 30, windowMs = 60_000): boolean {
  return memoryAllow(key, limit, windowMs);
}

function safeDocId(key: string): string {
  return key.replace(/[^a-zA-Z0-9._:@-]/g, "_").slice(0, 700);
}

/**
 * Rate limit async : mémoire + Firestore si disponible.
 * Retourne true si la requête est autorisée.
 */
export async function rateLimitAsync(
  key: string,
  limit = 30,
  windowMs = 60_000
): Promise<boolean> {
  // Toujours appliquer le plafond mémoire (protection locale)
  if (!memoryAllow(key, limit, windowMs)) return false;

  try {
    const id = safeDocId(key);
    const now = Date.now();
    const doc = await getDocument("_rate_limits", id);
    if (!doc) {
      await setDocument(
        "_rate_limits",
        id,
        { key, n: 1, t: now, windowMs },
        false
      );
      return true;
    }
    const t = Number(doc.t) || 0;
    const n = Number(doc.n) || 0;
    if (now - t > windowMs) {
      await setDocument(
        "_rate_limits",
        id,
        { key, n: 1, t: now, windowMs },
        true
      );
      return true;
    }
    if (n >= limit) return false;
    await setDocument(
      "_rate_limits",
      id,
      { key, n: n + 1, t, windowMs },
      true
    );
    return true;
  } catch {
    // Firestore indisponible → on s’appuie déjà sur la mémoire
    return true;
  }
}

/** IP client (Vercel / proxy) */
export function clientIp(req: { headers: Headers }): string {
  const xf = req.headers.get("x-forwarded-for");
  if (xf) return xf.split(",")[0].trim().slice(0, 64);
  return (
    req.headers.get("x-real-ip") ||
    req.headers.get("cf-connecting-ip") ||
    "unknown"
  ).slice(0, 64);
}
