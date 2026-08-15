/** Politique mots de passe + contrôle fuites (Have I Been Pwned k-anonymity) */

export function validatePasswordStrength(password: string): { ok: true } | { ok: false; reason: string } {
  if (password.length < 10) {
    return { ok: false, reason: "Mot de passe : minimum 10 caractères." };
  }
  if (!/[a-z]/.test(password) || !/[A-Z]/.test(password)) {
    return { ok: false, reason: "Mot de passe : au moins une majuscule et une minuscule." };
  }
  if (!/[0-9]/.test(password)) {
    return { ok: false, reason: "Mot de passe : au moins un chiffre." };
  }
  if (!/[^A-Za-z0-9]/.test(password)) {
    return { ok: false, reason: "Mot de passe : au moins un caractère spécial." };
  }
  const common = ["password", "motdepasse", "12345678", "azerty", "qwerty", "admin123", "ktp12345"];
  const lower = password.toLowerCase();
  if (common.some((c) => lower.includes(c))) {
    return { ok: false, reason: "Mot de passe trop courant — choisissez-en un autre." };
  }
  return { ok: true };
}

/** SHA-1 puis API HIBP range (k-anonymity) — ne jamais envoyer le mot de passe en clair */
export async function isPasswordBreached(password: string): Promise<boolean> {
  try {
    const buf = await crypto.subtle.digest("SHA-1", new TextEncoder().encode(password));
    const hash = Array.from(new Uint8Array(buf))
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("")
      .toUpperCase();
    const prefix = hash.slice(0, 5);
    const suffix = hash.slice(5);
    const res = await fetch(`https://api.pwnedpasswords.com/range/${prefix}`, {
      headers: { "Add-Padding": "true" },
    });
    if (!res.ok) return false; // fail open si API down (ne bloque pas l'inscription à cause d'HIBP)
    const text = await res.text();
    return text.split("\n").some((line) => line.split(":")[0]?.trim() === suffix);
  } catch {
    return false;
  }
}
