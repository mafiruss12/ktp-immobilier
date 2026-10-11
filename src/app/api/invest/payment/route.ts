import { NextResponse } from "next/server";
export async function POST() {
  return NextResponse.json({ error: "Paiements invest : branchez CinetPay côté Firebase (à finaliser)." }, { status: 501 });
}
