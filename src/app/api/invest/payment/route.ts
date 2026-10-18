import { NextRequest, NextResponse } from "next/server";
import { requireFirebaseUser } from "@/lib/firebase/require-user";
import { createDocument } from "@/lib/firebase/db";
import { initPaystackTransaction } from "@/lib/payments/paystack";

export async function POST(req: NextRequest) {
  const user = await requireFirebaseUser();
  if (!user) return NextResponse.json({ error: "Non authentifié" }, { status: 401 });

  const body = await req.json().catch(() => ({}));
  const amount = Number(body.amount || body.montant || 0);
  if (!amount || amount <= 0) {
    return NextResponse.json({ error: "Montant invalide" }, { status: 400 });
  }

  const email = String(body.email || user.email || "").trim();
  const origin = req.headers.get("origin") || process.env.NEXT_PUBLIC_APP_URL || "https://ktp-immobilier.vercel.app";
  const callback_url = String(body.callback_url || `${origin}/invest?paid=1`);
  const reference = `KTP-${Date.now()}`;

  const tx = await createDocument("payment_transactions", {
    user_id: user.uid,
    email,
    project_id: body.project_id || null,
    amount,
    currency: "XOF",
    status: "PENDING",
    provider: "paystack",
    reference,
    label: body.label || "Apport KTP Invest",
    created_at: new Date().toISOString(),
  });

  const pay = await initPaystackTransaction({
    amount,
    email: email || "client@ktp-immobilier.local",
    reference,
    callback_url,
    description: body.label || "Paiement KTP Immobilier",
    metadata: { user_id: user.uid, project_id: body.project_id || null },
  });

  if (!pay.ok || !pay.authorization_url) {
    return NextResponse.json({
      ok: false,
      transaction: tx,
      error: pay.error || "Paystack indisponible — vérifiez PAYSTACK_SECRET_KEY",
      message: "Transaction enregistrée. Configurez Paystack ou validez manuellement.",
    }, { status: 200 });
  }

  return NextResponse.json({
    ok: true,
    transaction: tx,
    authorization_url: pay.authorization_url,
    reference: pay.reference,
    message: "Redirigez le client vers authorization_url pour payer.",
  });
}
