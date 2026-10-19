import { NextResponse } from "next/server";

/** Ancien callback OAuth Supabase — redirige vers login Firebase. */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const next = url.searchParams.get("next") || "/auth/login";
  return NextResponse.redirect(new URL(next, url.origin));
}
