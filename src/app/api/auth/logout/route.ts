import { NextResponse } from "next/server";
import { clearFirebaseSessionCookies } from "@/lib/firebase/session";

export async function POST() {
  const res = NextResponse.json({ ok: true, provider: "firebase" });
  clearFirebaseSessionCookies(res);
  return res;
}
