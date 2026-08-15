/**
 * Trois mesures de fréquence (stats descriptives)
 * - absolue : effectif n_i
 * - relative : f_i = n_i / N (0..1)
 * - cumulée : F_k = somme des n jusqu'à k
 */

export type FrequencyRow = {
  key: string;
  label: string;
  absolute: number;
  relative: number; // 0..1
  relativePct: number; // 0..100
  cumulative: number;
  cumulativePct: number;
};

export function buildFrequencies(
  counts: { key: string; label: string; count: number }[]
): { total: number; rows: FrequencyRow[] } {
  const total = counts.reduce((s, c) => s + Math.max(0, c.count), 0);
  let running = 0;
  const rows: FrequencyRow[] = counts.map((c) => {
    const absolute = Math.max(0, c.count);
    running += absolute;
    const relative = total > 0 ? absolute / total : 0;
    const cumulativePct = total > 0 ? (running / total) * 100 : 0;
    return {
      key: c.key,
      label: c.label,
      absolute,
      relative,
      relativePct: Math.round(relative * 1000) / 10,
      cumulative: running,
      cumulativePct: Math.round(cumulativePct * 10) / 10,
    };
  });
  return { total, rows };
}

export function pct(n: number, d: number): number {
  if (!d) return 0;
  return Math.round((n / d) * 1000) / 10;
}
