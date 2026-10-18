/**
 * Paystack — KTP Immobilier / KTP Invest (XOF)
 * Secret key: process.env.PAYSTACK_SECRET_KEY uniquement serveur
 */

export type PaystackInitInput = {
  amount: number; // FCFA
  email: string;
  reference?: string;
  callback_url: string;
  description?: string;
  metadata?: Record<string, unknown>;
};

export async function initPaystackTransaction(input: PaystackInitInput): Promise<{
  ok: boolean;
  authorization_url?: string;
  reference?: string;
  error?: string;
}> {
  const secret = process.env.PAYSTACK_SECRET_KEY || process.env.PAYSTACK_SECRET;
  if (!secret) {
    return { ok: false, error: 'PAYSTACK_SECRET_KEY manquante' };
  }
  const amountFcfa = Math.round(Number(input.amount) || 0);
  if (amountFcfa < 100) return { ok: false, error: 'Montant minimum 100 XOF' };
  const email = String(input.email || '').trim();
  if (!email.includes('@')) return { ok: false, error: 'Email requis' };
  const reference = String(input.reference || `KTP-${Date.now()}`).slice(0, 50);

  try {
    const r = await fetch('https://api.paystack.co/transaction/initialize', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${secret}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        email,
        amount: amountFcfa * 100,
        currency: 'XOF',
        reference,
        callback_url: input.callback_url,
        channels: ['card', 'mobile_money'],
        metadata: {
          description: input.description || 'Paiement KTP Immobilier',
          ...(input.metadata || {}),
        },
      }),
    });
    const data = await r.json().catch(() => ({}));
    if (!data?.status || !data?.data?.authorization_url) {
      return { ok: false, error: data?.message || 'Échec Paystack' };
    }
    return {
      ok: true,
      authorization_url: data.data.authorization_url,
      reference: data.data.reference || reference,
    };
  } catch (e: unknown) {
    return { ok: false, error: e instanceof Error ? e.message : 'Erreur réseau' };
  }
}

export async function verifyPaystackTransaction(reference: string): Promise<{
  ok: boolean;
  amount_fcfa?: number;
  status?: string;
  error?: string;
  raw?: unknown;
}> {
  const secret = process.env.PAYSTACK_SECRET_KEY || process.env.PAYSTACK_SECRET;
  if (!secret) return { ok: false, error: 'PAYSTACK_SECRET_KEY manquante' };
  try {
    const r = await fetch(`https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`, {
      headers: { Authorization: `Bearer ${secret}` },
    });
    const data = await r.json().catch(() => ({}));
    if (!data?.status) return { ok: false, error: data?.message || 'Vérification échouée', raw: data };
    const tx = data.data || {};
    return {
      ok: tx.status === 'success',
      status: tx.status,
      amount_fcfa: typeof tx.amount === 'number' ? Math.round(tx.amount / 100) : undefined,
      raw: tx,
    };
  } catch (e: unknown) {
    return { ok: false, error: e instanceof Error ? e.message : 'Erreur réseau' };
  }
}
