import { NextResponse } from "next/server";

/** Ancien callback OAuth Supabase — redirige vers login Firebase. */
export async function GET() {
  return NextResponse.redirect(new URL("/auth/login", process.env.NEXT_PUBLIC_SITE_URL || "https://ktp-immobilier.vercel.app"));
}
