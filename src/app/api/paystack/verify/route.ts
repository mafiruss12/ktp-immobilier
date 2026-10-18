import { NextRequest, NextResponse } from "next/server";
import { verifyPaystackTransaction } from "@/lib/payments/paystack";

export async function GET(req: NextRequest) {
  const reference = req.nextUrl.searchParams.get("reference") || "";
  if (!reference) return NextResponse.json({ error: "reference manquante" }, { status: 400 });
  const result = await verifyPaystackTransaction(reference);
  return NextResponse.json(result, { status: result.ok ? 200 : 400 });
}
