import { NextResponse } from "next/server";

export const FB_ID_COOKIE = "fb_id_token";
export const FB_REFRESH_COOKIE = "fb_refresh_token";
export const FB_UID_COOKIE = "fb_uid";
export const FB_EMAIL_COOKIE = "fb_email";

const cookieBase = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path: "/",
};

export function setFirebaseSessionCookies(
  res: NextResponse,
  session: { idToken: string; refreshToken: string; localId: string; email: string; expiresIn?: string }
) {
  const maxAge = Math.min(Number(session.expiresIn) || 3600, 3600 * 24 * 14);
  res.cookies.set(FB_ID_COOKIE, session.idToken, { ...cookieBase, maxAge });
  res.cookies.set(FB_REFRESH_COOKIE, session.refreshToken, { ...cookieBase, maxAge: 60 * 60 * 24 * 30 });
  res.cookies.set(FB_UID_COOKIE, session.localId, { ...cookieBase, maxAge: 60 * 60 * 24 * 30 });
  res.cookies.set(FB_EMAIL_COOKIE, session.email, { ...cookieBase, maxAge: 60 * 60 * 24 * 30 });
}

export function clearFirebaseSessionCookies(res: NextResponse) {
  for (const name of [FB_ID_COOKIE, FB_REFRESH_COOKIE, FB_UID_COOKIE, FB_EMAIL_COOKIE]) {
    res.cookies.set(name, "", { ...cookieBase, maxAge: 0 });
  }
}

export function getAdminEmails(): string[] {
  const raw = process.env.FIREBASE_ADMIN_EMAILS || "mafi.russ123@gmail.com";
  return raw.split(",").map((s) => s.trim().toLowerCase()).filter(Boolean);
}
