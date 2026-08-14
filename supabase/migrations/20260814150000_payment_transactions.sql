-- Real payment tracking (via licensed aggregator)
CREATE TABLE IF NOT EXISTS public.payment_transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  projet_id UUID REFERENCES public.projets_invest(id) ON DELETE SET NULL,
  contribution_id UUID REFERENCES public.contributions(id) ON DELETE SET NULL,
  amount NUMERIC(14,0) NOT NULL,
  currency TEXT NOT NULL DEFAULT 'XOF',
  provider TEXT NOT NULL DEFAULT 'cinetpay',
  provider_reference TEXT,
  transaction_id TEXT UNIQUE,
  status TEXT NOT NULL DEFAULT 'PENDING'
    CHECK (status IN ('PENDING','PROCESSING','SUCCESS','FAILED','CANCELLED','REFUNDED','REVIEW')),
  raw_notify JSONB,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_pay_tx_user ON public.payment_transactions(user_id);
CREATE INDEX IF NOT EXISTS idx_pay_tx_projet ON public.payment_transactions(projet_id);

ALTER TABLE public.payment_transactions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "pay_own" ON public.payment_transactions;
CREATE POLICY "pay_own" ON public.payment_transactions FOR SELECT USING (
  auth.uid() = user_id
  OR EXISTS (SELECT 1 FROM profiles p WHERE p.id = auth.uid() AND p.role::text = 'SUPER_ADMIN')
);

DROP POLICY IF EXISTS "pay_admin_all" ON public.payment_transactions;
CREATE POLICY "pay_admin_all" ON public.payment_transactions FOR ALL USING (
  EXISTS (SELECT 1 FROM profiles p WHERE p.id = auth.uid() AND p.role::text = 'SUPER_ADMIN')
);

-- Expand contribution statuses for paid flows
ALTER TABLE public.contributions DROP CONSTRAINT IF EXISTS contributions_status_check;
ALTER TABLE public.contributions ADD CONSTRAINT contributions_status_check
  CHECK (status IN ('INTEREST','PENDING_MANUAL','PENDING_PAYMENT','SUCCESS','CONFIRMED_OFFLINE','CANCELLED','FAILED'));

-- Storage bucket note: create via dashboard if needed (kyc-docs, invest-docs)
