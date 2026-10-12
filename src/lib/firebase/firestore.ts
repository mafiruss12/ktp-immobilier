/**
 * Couche Firestore REST (serveur) — remplace Supabase PostgREST pour KTP Immobilier.
 * Auth : access token Google (service account) via JWT RS256.
 */
import jwt from "jsonwebtoken";
import { firebaseWebConfig } from "./config";

const TOKEN_URI = "https://oauth2.googleapis.com/token";
const SCOPE = "https://www.googleapis.com/auth/datastore https://www.googleapis.com/auth/devstorage.full_control https://www.googleapis.com/auth/cloud-platform";

let cachedToken: { token: string; exp: number } | null = null;

function getServiceAccount(): {
  client_email: string;
  private_key: string;
  project_id: string;
} | null {
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
  if (!raw) return null;
  try {
    const d = JSON.parse(raw);
    if (!d.client_email || !d.private_key) return null;
    return d;
  } catch {
    return null;
  }
}

export async function getGoogleAccessToken(): Promise<string | null> {
  if (cachedToken && cachedToken.exp > Date.now() + 60_000) return cachedToken.token;
  const sa = getServiceAccount();
  if (!sa) return null;
  const now = Math.floor(Date.now() / 1000);
  const assertion = jwt.sign(
    {
      iss: sa.client_email,
      sub: sa.client_email,
      aud: TOKEN_URI,
      iat: now,
      exp: now + 3600,
      scope: SCOPE,
    },
    sa.private_key,
    { algorithm: "RS256" }
  );
  const body = new URLSearchParams({
    grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
    assertion,
  });
  const res = await fetch(TOKEN_URI, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body,
  });
  if (!res.ok) return null;
  const json = (await res.json()) as { access_token: string; expires_in: number };
  cachedToken = {
    token: json.access_token,
    exp: Date.now() + (json.expires_in || 3600) * 1000,
  };
  return cachedToken.token;
}

function projectId() {
  return (
    process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID ||
    getServiceAccount()?.project_id ||
    firebaseWebConfig.projectId ||
    "ktp-immobilier"
  );
}

function baseDocs() {
  return `https://firestore.googleapis.com/v1/projects/${projectId()}/databases/(default)/documents`;
}

/** JS → valeur Firestore */
export function toFsValue(v: unknown): Record<string, unknown> {
  if (v === null || v === undefined) return { nullValue: null };
  if (typeof v === "string") return { stringValue: v };
  if (typeof v === "boolean") return { booleanValue: v };
  if (typeof v === "number") {
    if (Number.isInteger(v)) return { integerValue: String(v) };
    return { doubleValue: v };
  }
  if (Array.isArray(v)) {
    return { arrayValue: { values: v.map(toFsValue) } };
  }
  if (typeof v === "object") {
    const fields: Record<string, unknown> = {};
    for (const [k, val] of Object.entries(v as Record<string, unknown>)) {
      fields[k] = toFsValue(val);
    }
    return { mapValue: { fields } };
  }
  return { stringValue: String(v) };
}

/** Valeur Firestore → JS */
export function fromFsValue(v: Record<string, unknown> | undefined): unknown {
  if (!v) return null;
  if ("nullValue" in v) return null;
  if ("stringValue" in v) return v.stringValue as string;
  if ("booleanValue" in v) return v.booleanValue as boolean;
  if ("integerValue" in v) return Number(v.integerValue);
  if ("doubleValue" in v) return v.doubleValue as number;
  if ("timestampValue" in v) return v.timestampValue as string;
  if ("arrayValue" in v) {
    const vals = (v.arrayValue as { values?: Record<string, unknown>[] })?.values || [];
    return vals.map(fromFsValue);
  }
  if ("mapValue" in v) {
    const fields = (v.mapValue as { fields?: Record<string, Record<string, unknown>> })?.fields || {};
    const out: Record<string, unknown> = {};
    for (const [k, val] of Object.entries(fields)) out[k] = fromFsValue(val);
    return out;
  }
  return null;
}

export function docToObject(doc: {
  name?: string;
  fields?: Record<string, Record<string, unknown>>;
}): Record<string, unknown> {
  const id = doc.name ? doc.name.split("/").pop() || "" : "";
  const out: Record<string, unknown> = { id };
  const fields = doc.fields || {};
  for (const [k, val] of Object.entries(fields)) {
    out[k] = fromFsValue(val);
  }
  return out;
}

function fieldsFromObject(data: Record<string, unknown>) {
  const fields: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(data)) {
    if (k === "id") continue;
    fields[k] = toFsValue(v);
  }
  return fields;
}

async function authHeaders(): Promise<HeadersInit | null> {
  const token = await getGoogleAccessToken();
  if (!token) return null;
  return { Authorization: `Bearer ${token}`, "Content-Type": "application/json" };
}

export async function listCollection(
  collection: string,
  pageSize = 100
): Promise<Record<string, unknown>[]> {
  const headers = await authHeaders();
  if (!headers) return [];
  const url = `${baseDocs()}/${collection}?pageSize=${pageSize}`;
  const res = await fetch(url, { headers, cache: "no-store" });
  if (!res.ok) return [];
  const json = (await res.json()) as { documents?: { name?: string; fields?: Record<string, Record<string, unknown>> }[] };
  return (json.documents || []).map(docToObject);
}

export async function getDocument(
  collection: string,
  id: string
): Promise<Record<string, unknown> | null> {
  const headers = await authHeaders();
  if (!headers) return null;
  const res = await fetch(`${baseDocs()}/${collection}/${id}`, { headers, cache: "no-store" });
  if (res.status === 404) return null;
  if (!res.ok) return null;
  return docToObject(await res.json());
}

export async function setDocument(
  collection: string,
  id: string,
  data: Record<string, unknown>,
  merge = true
): Promise<Record<string, unknown> | null> {
  const headers = await authHeaders();
  if (!headers) return null;
  const fields = fieldsFromObject(data);
  const qs = merge
    ? "?" +
      Object.keys(fields)
        .map((k) => `updateMask.fieldPaths=${encodeURIComponent(k)}`)
        .join("&")
    : "";
  const res = await fetch(`${baseDocs()}/${collection}/${id}${qs}`, {
    method: "PATCH",
    headers,
    body: JSON.stringify({ fields }),
  });
  if (!res.ok) {
    const err = await res.text();
    console.error("setDocument", collection, id, res.status, err.slice(0, 300));
    return null;
  }
  return docToObject(await res.json());
}

export async function createDocument(
  collection: string,
  data: Record<string, unknown>,
  id?: string
): Promise<Record<string, unknown> | null> {
  const headers = await authHeaders();
  if (!headers) return null;
  const fields = fieldsFromObject(data);
  if (id) {
    const res = await fetch(`${baseDocs()}/${collection}?documentId=${encodeURIComponent(id)}`, {
      method: "POST",
      headers,
      body: JSON.stringify({ fields }),
    });
    if (!res.ok) {
      // exists → merge
      if (res.status === 409) return setDocument(collection, id, data, true);
      console.error("createDocument", await res.text());
      return null;
    }
    return docToObject(await res.json());
  }
  const res = await fetch(`${baseDocs()}/${collection}`, {
    method: "POST",
    headers,
    body: JSON.stringify({ fields }),
  });
  if (!res.ok) {
    console.error("createDocument", await res.text());
    return null;
  }
  return docToObject(await res.json());
}

export async function deleteDocument(collection: string, id: string): Promise<boolean> {
  const headers = await authHeaders();
  if (!headers) return false;
  const res = await fetch(`${baseDocs()}/${collection}/${id}`, { method: "DELETE", headers });
  return res.ok || res.status === 404;
}

/** Requête filtrée simple (un champ == valeur) */
export async function queryWhere(
  collection: string,
  field: string,
  op: "EQUAL" | "ARRAY_CONTAINS" = "EQUAL",
  value: unknown,
  limit = 100
): Promise<Record<string, unknown>[]> {
  const headers = await authHeaders();
  if (!headers) return [];
  const body = {
    structuredQuery: {
      from: [{ collectionId: collection }],
      where: {
        fieldFilter: {
          field: { fieldPath: field },
          op,
          value: toFsValue(value),
        },
      },
      limit,
    },
  };
  const res = await fetch(
    `https://firestore.googleapis.com/v1/projects/${projectId()}/databases/(default)/documents:runQuery`,
    { method: "POST", headers, body: JSON.stringify(body) }
  );
  if (!res.ok) return [];
  const rows = (await res.json()) as { document?: { name?: string; fields?: Record<string, Record<string, unknown>> } }[];
  return (rows || [])
    .filter((r) => r.document)
    .map((r) => docToObject(r.document!));
}
