import { NextResponse } from "next/server";
import { clearFirebaseSessionCookies } from "@/lib/firebase/session";

export async function POST() {
  const res = NextResponse.json({ ok: true });
  clearFirebaseSessionCookies(res);
  return res;
}
