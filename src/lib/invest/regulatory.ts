/** KTP Invest — garde-fous réglementaires (PRE_LAUNCH) */

export type RegulatoryMode = "PRE_LAUNCH" | "INTEREST_ONLY" | "AUTHORIZED";

export const DEFAULT_REGULATORY_MODE: RegulatoryMode = "PRE_LAUNCH";

export const REQUIRED_RISK_CATEGORIES = [
  "FONCIER",
  "JURIDIQUE",
  "CONSTRUCTION",
  "RETARD",
  "MARCHE",
  "COMMERCIALISATION",
  "FINANCIER",
  "LIQUIDITE",
  "PERTE_CAPITAL",
  "REGLEMENTAIRE",
] as const;

export const RISK_LABELS: Record<string, string> = {
  FONCIER: "Risque foncier",
  JURIDIQUE: "Risque juridique",
  CONSTRUCTION: "Risque de construction",
  RETARD: "Risque de retard",
  MARCHE: "Risque de marché",
  COMMERCIALISATION: "Risque de commercialisation",
  FINANCIER: "Risque financier",
  LIQUIDITE: "Risque de liquidité",
  PERTE_CAPITAL: "Risque de perte partielle ou totale du capital",
  REGLEMENTAIRE: "Risque réglementaire",
};

export const DEFAULT_DISCLAIMER =
  "Investir comporte des risques de perte partielle ou totale du capital. Aucun rendement n'est garanti. Les informations sont indicatives. KTP Invest n'est pas un établissement financier. En mode AUTHORIZED, les paiements passent par un agrégateur agréé. Capital non garanti. Cadre juridique local à respecter.";

export function assertInvestPaymentsAllowed(opts: {
  regulatoryMode: string;
  paymentsEnabled: boolean;
}): { ok: true } | { ok: false; reason: string } {
  if (opts.regulatoryMode !== "AUTHORIZED") {
    return {
      ok: false,
      reason:
        "Paiements d'investissement interdits : REGULATORY_MODE ≠ AUTHORIZED (mode actuel : " +
        opts.regulatoryMode +
        ").",
    };
  }
  if (!opts.paymentsEnabled) {
    return {
      ok: false,
      reason: "Paiements d'investissement désactivés (INVEST_PAYMENTS_ENABLED=false).",
    };
  }
  return { ok: true };
}

export function canOpenProjectForInterest(
  risksComplete: boolean,
  riskCount: number
): { ok: true } | { ok: false; reason: string } {
  if (!risksComplete || riskCount < REQUIRED_RISK_CATEGORIES.length) {
    return {
      ok: false,
      reason: `Risques incomplets : ${REQUIRED_RISK_CATEGORIES.length} catégories obligatoires avant publication.`,
    };
  }
  return { ok: true };
}

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 80);
}
