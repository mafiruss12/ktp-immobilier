/**
 * API métier KTP sur Firestore (remplace les appels Supabase .from(...)).
 */
import {
  createDocument,
  getDocument,
  listCollection,
  queryWhere,
  setDocument,
  deleteDocument,
} from "./firestore";
import { getAdminEmails } from "./session";

const nowIso = () => new Date().toISOString();

/** Appartenance stricte d’un bien à un utilisateur (jamais les biens « orphelins »). */
export function userOwnsBien(
  b: Record<string, unknown>,
  uid: string,
  email?: string
): boolean {
  if (!uid) return false;
  if (b.owner_user_id && String(b.owner_user_id) === uid) return true;
  if (b.created_by && String(b.created_by) === uid) return true;
  if (b.proprietaire_id && String(b.proprietaire_id) === uid) return true;
  // agent_id seul ne transfère PAS la propriété à un nouvel utilisateur
  if (email) {
    const oe = String(b.owner_email || "").toLowerCase();
    if (oe && oe === email.toLowerCase()) return true;
  }
  return false;
}


export async function ensureProfile(uid: string, email: string) {
  const existing = await getDocument("profiles", uid);
  if (existing) return existing;
  const isAdmin = getAdminEmails().includes(email.toLowerCase());
  const profile = {
    email: email.toLowerCase(),
    full_name: isAdmin ? "Admin KTP" : email.split("@")[0],
    phone: null as string | null,
    role: isAdmin ? "SUPER_ADMIN" : "CLIENT",
    agent_code: isAdmin ? "KTP-ADMIN-001" : null,
    avatar_url: null as string | null,
    is_active: true,
    created_at: nowIso(),
    updated_at: nowIso(),
  };
  await createDocument("profiles", profile, uid);
  return { id: uid, ...profile };
}

export async function getProfile(uid: string) {
  return getDocument("profiles", uid);
}

export async function listBiens(opts?: { status?: string; agentId?: string }) {
  let rows = await listCollection("biens", 200);
  if (opts?.status) rows = rows.filter((r) => r.status === opts.status);
  if (opts?.agentId) rows = rows.filter((r) => r.agent_id === opts.agentId);
  return rows;
}

export async function getBien(id: string) {
  return getDocument("biens", id);
}

export async function upsertBien(id: string | undefined, data: Record<string, unknown>) {
  const payload: Record<string, unknown> = { ...data, updated_at: nowIso() };
  if (!payload.created_at) payload.created_at = nowIso();
  if (id) {
    await setDocument("biens", id, payload, true);
    return getDocument("biens", id);
  }
  return createDocument("biens", payload);
}

export async function listVisites(opts?: { clientId?: string; agentId?: string }) {
  let rows = await listCollection("visites", 200);
  if (opts?.clientId) rows = rows.filter((r) => r.client_id === opts.clientId);
  if (opts?.agentId) rows = rows.filter((r) => r.agent_id === opts.agentId);
  return rows;
}

export async function listProprietaires() {
  return listCollection("proprietaires", 200);
}

export async function listNotifications(userId: string) {
  return queryWhere("notifications", "user_id", "EQUAL", userId, 50);
}

export async function listPublishedAnnonces() {
  return queryWhere("biens", "status", "EQUAL", "PUBLIE", 100);
}

export async function seedDemoIfEmpty() {
  const biens = await listCollection("biens", 5);
  return { seeded: false, count: biens.length };
}

/** Favoris chercheur (collection favorites, id = uid_bienId) */
export async function listFavorites(userId: string) {
  const rows = await listCollection("favorites", 200);
  return rows.filter((r) => String(r.user_id) === userId);
}

export async function addFavorite(userId: string, bienId: string) {
  const id = `${userId}_${bienId}`;
  await setDocument(
    "favorites",
    id,
    { user_id: userId, bien_id: bienId, created_at: nowIso() },
    false
  );
  return getDocument("favorites", id);
}

export async function removeFavorite(userId: string, bienId: string) {
  await deleteDocument("favorites", `${userId}_${bienId}`);
}

/** Critères de recherche sauvegardés sur le profil */
export async function getSearchPrefs(uid: string) {
  const p = await getDocument("profiles", uid);
  return (p?.search_prefs as Record<string, unknown>) || {};
}

export async function saveSearchPrefs(uid: string, prefs: Record<string, unknown>) {
  await setDocument(
    "profiles",
    uid,
    { search_prefs: prefs, updated_at: nowIso() },
    true
  );
  return prefs;
}

export async function createNotification(data: {
  user_id: string;
  title: string;
  body?: string;
  type?: string;
  link?: string;
  meta?: Record<string, unknown>;
}) {
  return createDocument("notifications", {
    ...data,
    read: false,
    created_at: nowIso(),
  });
}

/** Visites reçues sur les biens d'un propriétaire */
export async function listVisitesForOwner(ownerUid: string, ownerEmail?: string) {
  const biens = await listBiens();
  const mine = new Set(
    biens
      .filter((b) => userOwnsBien(b as Record<string, unknown>, ownerUid, ownerEmail))
      .map((b) => String(b.id))
  );
  const visites = await listCollection("visites", 200);
  return visites.filter((v) => mine.has(String(v.bien_id || "")));
}

export { deleteDocument, setDocument, createDocument, getDocument, listCollection, queryWhere };
