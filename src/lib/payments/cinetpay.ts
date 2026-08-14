/**
 * CinetPay Checkout API (XOF) — agrégateur agréé zone UEMOA.
 * Docs: https://docs.cinetpay.com
 * Env: CINETPAY_API_KEY, CINETPAY_SITE_ID, CINETPAY_SECRET_KEY (notify)
 */

export type CinetPayInitInput = {
  transactionId: string;
  amount: number;
  description: string;
  customerName: string;
  customerEmail?: string;
  customerPhone?: string;
  returnUrl: string;
  notifyUrl: string;
  metadata?: string;
};

export type CinetPayInitResult =
  | { ok: true; paymentUrl: string; paymentToken?: string }
  | { ok: false; error: string };

export function getCinetPayConfig() {
  const apiKey = process.env.CINETPAY_API_KEY || "";
  const siteId = process.env.CINETPAY_SITE_ID || "";
  const secretKey = process.env.CINETPAY_SECRET_KEY || "";
  return {
    apiKey,
    siteId,
    secretKey,
    configured: Boolean(apiKey && siteId),
  };
}

export async function initiateCinetPayPayment(
  input: CinetPayInitInput
): Promise<CinetPayInitResult> {
  const { apiKey, siteId, configured } = getCinetPayConfig();
  if (!configured) {
    return {
      ok: false,
      error:
        "CinetPay non configuré. Ajoutez CINETPAY_API_KEY et CINETPAY_SITE_ID sur Vercel.",
    };
  }

  // Montant entier XOF (pas de centimes)
  const amount = Math.round(Number(input.amount));
  if (!Number.isFinite(amount) || amount < 100) {
    return { ok: false, error: "Montant minimum 100 XOF." };
  }

  const body = {
    apikey: apiKey,
    site_id: siteId,
    transaction_id: input.transactionId,
    amount,
    currency: "XOF",
    description: input.description.slice(0, 100),
    return_url: input.returnUrl,
    notify_url: input.notifyUrl,
    channels: "ALL",
    lang: "fr",
    metadata: input.metadata || "",
    customer_name: input.customerName || "Investisseur KTP",
    customer_surname: "KTP",
    customer_email: input.customerEmail || "invest@ktp.local",
    customer_phone_number: (input.customerPhone || "2250700000000").replace(/\D/g, "").slice(-13),
    customer_address: "Abidjan",
    customer_city: "Abidjan",
    customer_country: "CI",
    customer_state: "AB",
    customer_zip_code: "0000",
  };

  try {
    const res = await fetch("https://api-checkout.cinetpay.com/v2/payment", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = await res.json().catch(() => ({}));
    if (data?.code === "201" && data?.data?.payment_url) {
      return {
        ok: true,
        paymentUrl: data.data.payment_url,
        paymentToken: data.data.payment_token,
      };
    }
    return {
      ok: false,
      error:
        data?.message ||
        data?.description ||
        `CinetPay erreur (${data?.code || res.status})`,
    };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Erreur réseau CinetPay" };
  }
}

/** Vérifie une transaction côté CinetPay (après notify) */
export async function checkCinetPayTransaction(transactionId: string) {
  const { apiKey, siteId, configured } = getCinetPayConfig();
  if (!configured) return { ok: false as const, status: "FAILED" };

  try {
    const res = await fetch("https://api-checkout.cinetpay.com/v2/payment/check", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        apikey: apiKey,
        site_id: siteId,
        transaction_id: transactionId,
      }),
    });
    const data = await res.json().catch(() => ({}));
    const status = data?.data?.status || data?.message;
    const paid = String(status).toUpperCase() === "ACCEPTED";
    return { ok: paid, status: paid ? "SUCCESS" : "FAILED", raw: data };
  } catch {
    return { ok: false as const, status: "FAILED" };
  }
}
