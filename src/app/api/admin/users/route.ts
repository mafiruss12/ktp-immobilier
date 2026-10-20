import { NextRequest, NextResponse } from "next/server";
import { requireFirebaseRole } from "@/lib/firebase/require-user";
import {
  listCollection,
  setDocument,
  deleteDocument,
} from "@/lib/firebase/db";
import { firebaseWebConfig } from "@/lib/firebase/config";
import { getGoogleAccessToken } from "@/lib/firebase/firestore";

const ALLOWED_ROLES = [
  "CLIENT",
  "PROPRIETAIRE",
  "AGENT",
  "INVESTISSEUR",
  "SUPER_ADMIN",
] as const;

function authAdminUrl(path: string) {
  const pid = firebaseWebConfig.projectId;
  return `https://identitytoolkit.googleapis.com/v1/projects/${pid}${path}`;
}

async function adminAuthFetch(path: string, body: Record<string, unknown>) {
  const token = await getGoogleAccessToken();
  if (!token) return { ok: false as const, error: "Admin token indisponible (service account)" };
  const res = await fetch(authAdminUrl(path), {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(body),
  });
  const text = await res.text();
  let json: Record<string, unknown> = {};
  try {
    json = JSON.parse(text) as Record<string, unknown>;
  } catch {
    json = { raw: text };
  }
  if (!res.ok) {
    const msg =
      (json.error as { message?: string } | undefined)?.message ||
      text.slice(0, 200) ||
      "Erreur Auth Firebase";
    return { ok: false as const, error: msg, status: res.status };
  }
  return { ok: true as const, data: json };
}

export async function GET() {
  const r = await requireFirebaseRole(["SUPER_ADMIN", "AGENT"]);
  if (r.error || !r.user) return NextResponse.json({ error: r.error }, { status: r.status });
  const users = await listCollection("profiles", 300);
  return NextResponse.json({ users });
}

/** Créer un utilisateur (Auth + profil Firestore) */
export async function POST(req: NextRequest) {
  const r = await requireFirebaseRole(["SUPER_ADMIN"]);
  if (r.error || !r.user) return NextResponse.json({ error: r.error }, { status: r.status });

  const body = await req.json().catch(() => ({}));
  const email = String(body.email || "").trim().toLowerCase();
  const password = String(body.password || body.new_password || "");
  const full_name = String(body.full_name || body.name || "").trim();
  let role = String(body.role || "CLIENT").toUpperCase();
  if (!ALLOWED_ROLES.includes(role as (typeof ALLOWED_ROLES)[number])) {
    role = "CLIENT";
  }

  if (!email || !email.includes("@")) {
    return NextResponse.json({ error: "E-mail invalide" }, { status: 400 });
  }
  if (password.length < 6) {
    return NextResponse.json(
      { error: "Mot de passe : minimum 6 caractères" },
      { status: 400 }
    );
  }

  // 1) Créer le compte Firebase Auth
  const created = await adminAuthFetch("/accounts", {
    email,
    password,
    displayName: full_name || email.split("@")[0],
  });
  if (!created.ok) {
    return NextResponse.json(
      { error: `Création Auth: ${created.error}` },
      { status: created.status || 400 }
    );
  }

  const localId = String(
    created.data.localId || created.data.local_id || ""
  );
  if (!localId) {
    return NextResponse.json(
      { error: "Auth OK mais UID manquant" },
      { status: 500 }
    );
  }

  const now = new Date().toISOString();
  await setDocument(
    "profiles",
    localId,
    {
      email,
      full_name: full_name || email.split("@")[0],
      role,
      is_active: true,
      created_at: now,
      updated_at: now,
      created_by_admin: r.user.uid,
    },
    false
  );

  return NextResponse.json({
    ok: true,
    user: {
      id: localId,
      email,
      full_name: full_name || email.split("@")[0],
      role,
      is_active: true,
    },
  });
}

export async function PATCH(req: NextRequest) {
  const r = await requireFirebaseRole(["SUPER_ADMIN"]);
  if (r.error || !r.user) return NextResponse.json({ error: r.error }, { status: r.status });
  const body = await req.json().catch(() => ({}));
  const id = String(body.id || "");
  if (!id) return NextResponse.json({ error: "id requis" }, { status: 400 });

  const patch: Record<string, unknown> = { updated_at: new Date().toISOString() };

  if (body.role) {
    const role = String(body.role).toUpperCase();
    if (!ALLOWED_ROLES.includes(role as (typeof ALLOWED_ROLES)[number])) {
      return NextResponse.json({ error: "Rôle invalide" }, { status: 400 });
    }
    patch.role = role;
  }
  if (body.is_active !== undefined) {
    patch.is_active = Boolean(body.is_active);
  }
  if (body.full_name !== undefined) {
    patch.full_name = String(body.full_name || "").trim();
  }
  if (body.email !== undefined) {
    patch.email = String(body.email || "").trim().toLowerCase();
  }

  if (Object.keys(patch).length > 1) {
    await setDocument("profiles", id, patch, true);
  }

  if (body.new_password) {
    const pwd = String(body.new_password);
    if (pwd.length < 6) {
      return NextResponse.json({ error: "Mot de passe trop court" }, { status: 400 });
    }
    const upd = await adminAuthFetch("/accounts:update", {
      localId: id,
      password: pwd,
    });
    if (!upd.ok) {
      return NextResponse.json(
        { error: `Reset MDP: ${upd.error}` },
        { status: 400 }
      );
    }
  }

  return NextResponse.json({ ok: true });
}

/** Supprimer Auth + profil */
export async function DELETE(req: NextRequest) {
  const r = await requireFirebaseRole(["SUPER_ADMIN"]);
  if (r.error || !r.user) return NextResponse.json({ error: r.error }, { status: r.status });

  const body = await req.json().catch(() => ({}));
  const id =
    String(body.id || "") ||
    req.nextUrl.searchParams.get("id") ||
    "";
  if (!id) return NextResponse.json({ error: "id requis" }, { status: 400 });

  if (id === r.user.uid) {
    return NextResponse.json(
      { error: "Vous ne pouvez pas supprimer votre propre compte admin." },
      { status: 400 }
    );
  }

  // Auth delete
  const del = await adminAuthFetch("/accounts:delete", { localId: id });
  // Même si Auth échoue (déjà absent), on nettoie le profil
  const profileOk = await deleteDocument("profiles", id);

  if (!del.ok && !profileOk) {
    return NextResponse.json(
      { error: `Suppression impossible: ${del.error}` },
      { status: 400 }
    );
  }

  return NextResponse.json({
    ok: true,
    auth_deleted: del.ok,
    profile_deleted: profileOk,
    warning: del.ok ? undefined : del.error,
  });
}
