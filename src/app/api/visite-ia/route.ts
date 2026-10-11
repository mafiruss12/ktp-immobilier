import { NextResponse } from "next/server";
export async function POST() {
  return NextResponse.json({
    ok: true,
    reply: "Bonjour, je suis l'assistant KTP. Indiquez le bien et vos disponibilités pour organiser une visite.",
  });
}
