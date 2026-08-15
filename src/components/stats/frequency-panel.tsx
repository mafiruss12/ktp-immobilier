"use client";

import type { FrequencyRow } from "@/lib/stats/frequencies";

export function FrequencyPanel({
  title,
  subtitle,
  total,
  rows,
  accent = "orange",
}: {
  title: string;
  subtitle?: string;
  total: number;
  rows: FrequencyRow[];
  accent?: "orange" | "blue" | "emerald";
}) {
  const bar =
    accent === "blue" ? "bg-blue-500" : accent === "emerald" ? "bg-emerald-500" : "bg-orange-500";
  const soft =
    accent === "blue"
      ? "bg-blue-50 border-blue-100"
      : accent === "emerald"
        ? "bg-emerald-50 border-emerald-100"
        : "bg-orange-50 border-orange-100";

  return (
    <section className={`rounded-2xl border ${soft} p-5 space-y-4`}>
      <div>
        <h2 className="font-semibold text-slate-900">{title}</h2>
        {subtitle && <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>}
        <p className="text-sm text-slate-600 mt-2">
          Total (N) = <strong>{total}</strong>
        </p>
      </div>

      <div className="grid sm:grid-cols-3 gap-3 text-center">
        <div className="rounded-xl bg-white border border-slate-100 p-3">
          <p className="text-[10px] uppercase tracking-wide text-slate-400">Fréquence absolue</p>
          <p className="text-xs text-slate-500 mt-1">Effectifs nᵢ</p>
        </div>
        <div className="rounded-xl bg-white border border-slate-100 p-3">
          <p className="text-[10px] uppercase tracking-wide text-slate-400">Fréquence relative</p>
          <p className="text-xs text-slate-500 mt-1">fᵢ = nᵢ / N (%)</p>
        </div>
        <div className="rounded-xl bg-white border border-slate-100 p-3">
          <p className="text-[10px] uppercase tracking-wide text-slate-400">Fréquence cumulée</p>
          <p className="text-xs text-slate-500 mt-1">Fₖ = Σ n (progression)</p>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-xs text-slate-500 border-b">
              <th className="py-2 pr-2">Catégorie</th>
              <th className="py-2 pr-2">Absolue</th>
              <th className="py-2 pr-2">Relative</th>
              <th className="py-2">Cumulée</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.key} className="border-b border-slate-100/80">
                <td className="py-2.5 pr-2 font-medium text-slate-800">{r.label}</td>
                <td className="py-2.5 pr-2 tabular-nums">{r.absolute}</td>
                <td className="py-2.5 pr-2">
                  <div className="flex items-center gap-2 min-w-[100px]">
                    <div className="flex-1 h-1.5 rounded-full bg-slate-100 overflow-hidden">
                      <div className={`h-full ${bar}`} style={{ width: `${Math.min(100, r.relativePct)}%` }} />
                    </div>
                    <span className="text-xs tabular-nums w-12 text-right">{r.relativePct}%</span>
                  </div>
                </td>
                <td className="py-2.5">
                  <div className="flex items-center gap-2 min-w-[100px]">
                    <div className="flex-1 h-1.5 rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className={`h-full ${bar} opacity-70`}
                        style={{ width: `${Math.min(100, r.cumulativePct)}%` }}
                      />
                    </div>
                    <span className="text-xs tabular-nums w-12 text-right">{r.cumulativePct}%</span>
                  </div>
                  <span className="text-[10px] text-slate-400">Σ = {r.cumulative}</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
