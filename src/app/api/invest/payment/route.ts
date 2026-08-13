import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { assertInvestPaymentsAllowed, DEFAULT_REGULATORY_MODE } from "@/lib/invest/regulatory";

export async function POST() {
  const supabase = await createClient();
  let mode = DEFAULT_REGULATORY_MODE;
  let paymentsEnabled = false;

  try {
    const { data } = await supabase
      .from("system_settings")
      .select("key, value")
      .in("key", ["REGULATORY_MODE", "INVEST_PAYMENTS_ENABLED"]);
    for (const row of data || []) {
      if (row.key === "REGULATORY_MODE") mode = row.value as typeof mode;
      if (row.key === "INVEST_PAYMENTS_ENABLED") paymentsEnabled = row.value === "true";
    }
  } catch {
    /* defaults */
  }

  const gate = assertInvestPaymentsAllowed({
    regulatoryMode: mode,
    paymentsEnabled,
  });

  if (!gate.ok) {
    return NextResponse.json(
      {
        error: gate.reason,
        regulatory_mode: mode,
        payments_enabled: false,
        code: "INVEST_PAYMENTS_BLOCKED",
      },
      { status: 403 }
    );
  }

  return NextResponse.json(
    {
      error: "Provider de paiement non configuré. Collecte non activée.",
      code: "PAYMENT_PROVIDER_NOT_CONFIGURED",
    },
    { status: 501 }
  );
}
