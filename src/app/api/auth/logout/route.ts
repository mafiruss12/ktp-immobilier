import { NextResponse } from "next/server";
import {
  FB_EMAIL_COOKIE,
  FB_ID_COOKIE,
  FB_REFRESH_COOKIE,
  FB_UID_COOKIE,
} from "@/lib/firebase/session";

export async function POST() {
  const res = NextResponse.json({ ok: true });
  for (const name of [FB_ID_COOKIE, FB_REFRESH_COOKIE, FB_UID_COOKIE, FB_EMAIL_COOKIE]) {
    res.cookies.set(name, "", { httpOnly: true, path: "/", maxAge: 0 });
  }
  // clear legacy supabase cookies if any
  for (const name of ["sb-access-token", "sb-refresh-token"]) {
    res.cookies.set(name, "", { httpOnly: true, path: "/", maxAge: 0 });
  }
  return res;
}
