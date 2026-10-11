import { NextRequest, NextResponse } from "next/server";
import { requireFirebaseUser } from "@/lib/firebase/require-user";
import { createDocument } from "@/lib/firebase/db";

export async function POST(req: NextRequest) {
  const user = await requireFirebaseUser();
  if (!user) return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  const body = await req.json().catch(() => ({}));
  const amount = Number(body.amount || body.montant || 0);
  if (!amount || amount <= 0) {
    return NextResponse.json({ error: "Montant invalide" }, { status: 400 });
  }
  // Enregistrement local en attendant CinetPay live
  const tx = await createDocument("payment_transactions", {
    user_id: user.uid,
    email: user.email,
    project_id: body.project_id || null,
    amount,
    currency: "XOF",
    status: "PENDING_MANUAL",
    label: body.label || "Apport KTP Invest",
    created_at: new Date().toISOString(),
    note: "Paiement enregistré côté Firebase — validation manuelle / CinetPay à brancher",
  });
  return NextResponse.json({
    ok: true,
    transaction: tx,
    message: "Demande enregistrée. Un agent validera le paiement (mode manuel).",
  });
}
