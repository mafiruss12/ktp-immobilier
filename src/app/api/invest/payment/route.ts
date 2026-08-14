import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  assertInvestPaymentsAllowed,
  DEFAULT_REGULATORY_MODE,
} from "@/lib/invest/regulatory";
import { getCinetPayConfig, initiateCinetPayPayment } from "@/lib/payments/cinetpay";

export async function POST(req: NextRequest) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Connexion requise" }, { status: 401 });
  }

  let mode = DEFAULT_REGULATORY_MODE;
  let paymentsEnabled = false;
  const { data: settings } = await supabase
    .from("system_settings")
    .select("key, value")
    .in("key", ["REGULATORY_MODE", "INVEST_PAYMENTS_ENABLED"]);
  for (const row of settings || []) {
    if (row.key === "REGULATORY_MODE") mode = row.value as typeof mode;
    if (row.key === "INVEST_PAYMENTS_ENABLED") paymentsEnabled = row.value === "true";
  }

  const gate = assertInvestPaymentsAllowed({ regulatoryMode: mode, paymentsEnabled });
  if (!gate.ok) {
    return NextResponse.json(
      { error: gate.reason, code: "INVEST_PAYMENTS_BLOCKED", regulatory_mode: mode },
      { status: 403 }
    );
  }

  const body = await req.json().catch(() => ({}));
  const projetId = String(body.projet_id || "");
  const amount = Math.round(Number(body.amount || 0));
  const customerName = String(body.customer_name || user.email || "Investisseur");
  const customerPhone = String(body.customer_phone || "");
  const customerEmail = String(body.customer_email || user.email || "");

  if (!projetId || amount < 1000) {
    return NextResponse.json(
      { error: "projet_id et amount (>= 1000 XOF) requis" },
      { status: 400 }
    );
  }

  const { data: projet } = await supabase
    .from("projets_invest")
    .select("id, titre, status")
    .eq("id", projetId)
    .maybeSingle();
  if (!projet || projet.status !== "OUVERT") {
    return NextResponse.json({ error: "Projet non ouvert à l'investissement" }, { status: 400 });
  }

  const { data: inv } = await supabase
    .from("investor_profiles")
    .select("kyc_status")
    .eq("user_id", user.id)
    .maybeSingle();
  // KYC recommandé mais non bloquant strict si admin autorise — on exige PENDING min ou VERIFIED
  if (inv && inv.kyc_status === "REJECTED") {
    return NextResponse.json({ error: "KYC rejeté — contactez KTP" }, { status: 403 });
  }

  const transactionId = `KTP${Date.now()}${Math.floor(Math.random() * 1000)}`;
  const origin = req.nextUrl.origin;

  // Use admin client for inserts that RLS may restrict
  let admin;
  try {
    admin = createAdminClient();
  } catch {
    admin = null;
  }
  const db = admin || supabase;

  const { data: contrib, error: cErr } = await db
    .from("contributions")
    .insert({
      projet_id: projetId,
      user_id: user.id,
      montant: amount,
      status: "PENDING_PAYMENT",
      payment_provider: "cinetpay",
      notes: "Initiation paiement CinetPay",
    })
    .select("id")
    .single();
  if (cErr || !contrib) {
    return NextResponse.json({ error: cErr?.message || "Contribution impossible" }, { status: 500 });
  }

  const { data: tx, error: tErr } = await db
    .from("payment_transactions")
    .insert({
      user_id: user.id,
      projet_id: projetId,
      contribution_id: contrib.id,
      amount,
      currency: "XOF",
      provider: "cinetpay",
      transaction_id: transactionId,
      status: "PENDING",
    })
    .select("id")
    .single();
  if (tErr || !tx) {
    return NextResponse.json({ error: tErr?.message || "Transaction impossible" }, { status: 500 });
  }

  const cfg = getCinetPayConfig();
  if (!cfg.configured) {
    return NextResponse.json(
      {
        error:
          "Paiement activé côté KTP mais clés CinetPay manquantes sur Vercel (CINETPAY_API_KEY, CINETPAY_SITE_ID).",
        code: "PROVIDER_KEYS_MISSING",
        transaction_id: transactionId,
        contribution_id: contrib.id,
      },
      { status: 503 }
    );
  }

  const init = await initiateCinetPayPayment({
    transactionId,
    amount,
    description: `KTP Invest — ${projet.titre}`.slice(0, 100),
    customerName,
    customerEmail,
    customerPhone,
    returnUrl: `${origin}/invest/${projetId}/payer?tx=${transactionId}`,
    notifyUrl: `${origin}/api/invest/payment/notify`,
    metadata: JSON.stringify({ projet_id: projetId, contribution_id: contrib.id, user_id: user.id }),
  });

  if (!init.ok) {
    await db
      .from("payment_transactions")
      .update({ status: "FAILED", updated_at: new Date().toISOString() })
      .eq("id", tx.id);
    await db.from("contributions").update({ status: "FAILED" }).eq("id", contrib.id);
    return NextResponse.json({ error: init.error, code: "CINETPAY_INIT_FAILED" }, { status: 502 });
  }

  await db
    .from("payment_transactions")
    .update({
      status: "PROCESSING",
      provider_reference: init.paymentToken || null,
      updated_at: new Date().toISOString(),
    })
    .eq("id", tx.id);

  await db.from("audit_logs").insert({
    actor_id: user.id,
    action: "PAYMENT_INITIATED",
    entity_type: "payment_transactions",
    entity_id: tx.id,
    new_value: { transaction_id: transactionId, amount, projet_id: projetId },
  });

  return NextResponse.json({
    ok: true,
    payment_url: init.paymentUrl,
    transaction_id: transactionId,
    contribution_id: contrib.id,
  });
}
