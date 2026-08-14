import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { checkCinetPayTransaction } from "@/lib/payments/cinetpay";

/**
 * Webhook CinetPay (notify_url) — confirmation serveur uniquement.
 */
export async function POST(req: NextRequest) {
  let payload: Record<string, unknown> = {};
  const contentType = req.headers.get("content-type") || "";
  try {
    if (contentType.includes("application/json")) {
      payload = await req.json();
    } else {
      const form = await req.formData();
      form.forEach((v, k) => {
        payload[k] = String(v);
      });
    }
  } catch {
    payload = {};
  }

  const transactionId = String(
    payload.transaction_id || payload.cpm_trans_id || payload.transId || ""
  );
  if (!transactionId) {
    return NextResponse.json({ error: "transaction_id manquant" }, { status: 400 });
  }

  let admin;
  try {
    admin = createAdminClient();
  } catch {
    return NextResponse.json({ error: "Admin client indisponible" }, { status: 500 });
  }

  const { data: tx } = await admin
    .from("payment_transactions")
    .select("id, contribution_id, projet_id, amount, status")
    .eq("transaction_id", transactionId)
    .maybeSingle();

  if (!tx) {
    return NextResponse.json({ error: "Transaction inconnue" }, { status: 404 });
  }

  // Vérification côté CinetPay
  const check = await checkCinetPayTransaction(transactionId);
  const success = check.ok;

  await admin
    .from("payment_transactions")
    .update({
      status: success ? "SUCCESS" : "FAILED",
      raw_notify: payload,
      updated_at: new Date().toISOString(),
    })
    .eq("id", tx.id);

  if (tx.contribution_id) {
    await admin
      .from("contributions")
      .update({
        status: success ? "SUCCESS" : "FAILED",
        payment_ref: transactionId,
        updated_at: new Date().toISOString(),
      })
      .eq("id", tx.contribution_id);
  }

  if (success && tx.projet_id) {
    // Incrémente montant_engage
    const { data: pr } = await admin
      .from("projets_invest")
      .select("montant_engage")
      .eq("id", tx.projet_id)
      .maybeSingle();
    const prev = Number(pr?.montant_engage || 0);
    await admin
      .from("projets_invest")
      .update({
        montant_engage: prev + Number(tx.amount),
        updated_at: new Date().toISOString(),
      })
      .eq("id", tx.projet_id);
  }

  await admin.from("audit_logs").insert({
    action: success ? "PAYMENT_SUCCESS" : "PAYMENT_FAILED",
    entity_type: "payment_transactions",
    entity_id: tx.id,
    new_value: { transaction_id: transactionId, payload, check },
  });

  return NextResponse.json({ ok: true, status: success ? "SUCCESS" : "FAILED" });
}
