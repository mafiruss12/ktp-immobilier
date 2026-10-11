import { firebaseWebConfig } from "./config";

const ID_TOOLKIT = "https://identitytoolkit.googleapis.com/v1";

export type FirebaseSignInResult = {
  idToken: string;
  refreshToken: string;
  localId: string;
  email: string;
  expiresIn: string;
};

export async function firebaseSignInWithPassword(
  email: string,
  password: string
): Promise<{ data?: FirebaseSignInResult; error?: string; code?: string }> {
  const key = firebaseWebConfig.apiKey;
  if (!key) return { error: "Firebase non configuré.", code: "NO_CONFIG" };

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
    const err = String(json?.error?.message || "INVALID_CREDENTIALS");
    if (err.includes("EMAIL_NOT_FOUND") || err.includes("INVALID_PASSWORD") || err.includes("INVALID_LOGIN")) {
      return { error: "Email ou mot de passe incorrect.", code: "INVALID_CREDENTIALS" };
    }
    if (err.includes("USER_DISABLED")) {
      return { error: "Compte désactivé.", code: "ACCOUNT_DISABLED" };
    }
    if (err.includes("TOO_MANY_ATTEMPTS")) {
      return { error: "Trop de tentatives. Réessayez plus tard.", code: "RATE_LIMITED" };
    }
    return { error: "Email ou mot de passe incorrect.", code: "INVALID_CREDENTIALS" };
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

export async function firebaseSignUp(
  email: string,
  password: string,
  displayName?: string
): Promise<{ data?: FirebaseSignInResult; error?: string; code?: string }> {
  const key = firebaseWebConfig.apiKey;
  if (!key) return { error: "Firebase non configuré.", code: "NO_CONFIG" };

  const res = await fetch(`${ID_TOOLKIT}/accounts:signUp?key=${encodeURIComponent(key)}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      email,
      password,
      returnSecureToken: true,
      displayName: displayName || undefined,
    }),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = String(json?.error?.message || "");
    if (err.includes("EMAIL_EXISTS")) {
      return { error: "Cet email est déjà utilisé.", code: "EMAIL_EXISTS" };
    }
    if (err.includes("WEAK_PASSWORD")) {
      return { error: "Mot de passe trop faible (min. 6 caractères).", code: "WEAK_PASSWORD" };
    }
    return { error: "Inscription impossible.", code: "SIGNUP_FAILED" };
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

/** Vérifie un idToken Firebase (lookup). */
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
  const res = await fetch(
    `${ID_TOOLKIT}/accounts:update?key=${encodeURIComponent(key)}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ idToken, password: newPassword, returnSecureToken: true }),
    }
  );
  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    return { ok: false, error: String(json?.error?.message || "Changement impossible") };
  }
  return { ok: true };
}
