import { firebaseWebConfig } from "./config";

const ID_TOOLKIT = "https://identitytoolkit.googleapis.com/v1";

export async function firebaseSignInWithPassword(
  email: string,
  password: string
): Promise<
  | {
      data: {
        idToken: string;
        refreshToken: string;
        localId: string;
        email: string;
        expiresIn: string;
      };
    }
  | { error: string }
> {
  const key = firebaseWebConfig.apiKey;
  if (!key) return { error: "Firebase non configuré." };
  const res = await fetch(
    `${ID_TOOLKIT}/accounts:signInWithPassword?key=${encodeURIComponent(key)}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password, returnSecureToken: true }),
    }
  );
  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    const code = String(json?.error?.message || "");
    if (code.includes("INVALID_PASSWORD") || code.includes("INVALID_LOGIN_CREDENTIALS")) {
      return { error: "Mot de passe incorrect." };
    }
    if (code.includes("EMAIL_NOT_FOUND")) return { error: "Compte introuvable." };
    if (code.includes("USER_DISABLED")) return { error: "Compte désactivé." };
    if (code.includes("TOO_MANY_ATTEMPTS")) return { error: "Trop de tentatives. Réessayez plus tard." };
    return { error: code || "Connexion impossible." };
  }
  return {
    data: {
      idToken: json.idToken,
      refreshToken: json.refreshToken,
      localId: json.localId,
      email: json.email,
      expiresIn: json.expiresIn || "3600",
    },
  };
}

export async function firebaseLookupIdToken(
  idToken: string
): Promise<{ uid?: string; email?: string; error?: string }> {
  const key = firebaseWebConfig.apiKey;
  if (!key || !idToken) return { error: "missing" };
  const res = await fetch(`${ID_TOOLKIT}/accounts:lookup?key=${encodeURIComponent(key)}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ idToken }),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) return { error: String(json?.error?.message || "invalid") };
  const u = (json.users || [])[0];
  if (!u) return { error: "no_user" };
  return { uid: u.localId, email: u.email };
}

export async function firebaseChangePassword(
  idToken: string,
  newPassword: string
): Promise<{ ok: boolean; error?: string }> {
  const key = firebaseWebConfig.apiKey;
  if (!key) return { ok: false, error: "Firebase non configuré." };
  const res = await fetch(`${ID_TOOLKIT}/accounts:update?key=${encodeURIComponent(key)}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ idToken, password: newPassword, returnSecureToken: true }),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    return { ok: false, error: String(json?.error?.message || "Changement impossible") };
  }
  return { ok: true };
}

export async function firebaseSendPasswordReset(
  email: string
): Promise<{ ok: boolean; error?: string }> {
  const key = firebaseWebConfig.apiKey;
  if (!key) return { ok: false, error: "Firebase non configuré." };
  const res = await fetch(`${ID_TOOLKIT}/accounts:sendOobCode?key=${encodeURIComponent(key)}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ requestType: "PASSWORD_RESET", email }),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    const code = String(json?.error?.message || "");
    if (code.includes("EMAIL_NOT_FOUND")) {
      return { ok: true };
    }
    return { ok: false, error: code || "Envoi impossible." };
  }
  return { ok: true };
}

export async function firebaseSendEmailVerification(
  idToken: string
): Promise<{ ok: boolean; error?: string }> {
  const key = firebaseWebConfig.apiKey;
  if (!key) return { ok: false, error: "Firebase non configuré." };
  const res = await fetch(`${ID_TOOLKIT}/accounts:sendOobCode?key=${encodeURIComponent(key)}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ requestType: "VERIFY_EMAIL", idToken }),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    return { ok: false, error: String(json?.error?.message || "Envoi impossible") };
  }
  return { ok: true };
}


/** Renouvelle l'idToken à partir du refreshToken (évite la déconnexion en naviguant). */
export async function firebaseRefreshIdToken(
  refreshToken: string
): Promise<
  | {
      idToken: string;
      refreshToken: string;
      expiresIn: string;
      localId?: string;
    }
  | { error: string }
> {
  const key = firebaseWebConfig.apiKey;
  if (!key || !refreshToken) return { error: "missing" };
  const res = await fetch(
    `https://securetoken.googleapis.com/v1/token?key=${encodeURIComponent(key)}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        grant_type: "refresh_token",
        refresh_token: refreshToken,
      }).toString(),
    }
  );
  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    return { error: String(json?.error?.message || json?.error || "refresh_failed") };
  }
  return {
    idToken: json.id_token,
    refreshToken: json.refresh_token || refreshToken,
    expiresIn: String(json.expires_in || "3600"),
    localId: json.user_id,
  };
}
