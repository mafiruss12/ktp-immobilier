import { NextRequest, NextResponse } from "next/server";
import { randomBytes } from "crypto";

export const CSRF_COOKIE = "ktp_csrf";
export const CSRF_HEADER = "x-csrf-token";

export function createCsrfToken(): string {
  return randomBytes(24).toString("hex");
}

export function setCsrfCookie(res: NextResponse, token: string) {
  res.cookies.set(CSRF_COOKIE, token, {
    httpOnly: false, // lu par le JS pour l’envoyer en header
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    maxAge: 60 * 60 * 8,
  });
}

/** Vérifie double-submit cookie (cookie == header) pour POST auth */
export function assertCsrf(req: NextRequest): boolean {
  // En dev, tolérant si header absent (formulaires simples)
  if (process.env.NODE_ENV !== "production") {
    const h = req.headers.get(CSRF_HEADER);
    if (!h) return true;
  }
  const cookie = req.cookies.get(CSRF_COOKIE)?.value || "";
  const header = req.headers.get(CSRF_HEADER) || "";
  if (!cookie || !header) return false;
  if (cookie.length < 16 || header.length < 16) return false;
  return cookie === header;
}
