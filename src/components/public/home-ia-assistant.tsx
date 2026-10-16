"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";

type Result = {
  id: string;
  titre: string;
  adresse: string;
  prix: number | null;
  transaction: string;
  type: string;
  cover_url: string;
  href: string;
  score: number;
};

type Msg = { role: "assistant" | "user"; content: string };

export function HomeIaAssistant() {
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState("welcome");
  const [prefs, setPrefs] = useState<Record<string, unknown>>({});
  const [options, setOptions] = useState<string[]>([]);
  const [filter, setFilter] = useState("");
  const [messages, setMessages] = useState<Msg[]>([
    {
      role: "assistant",
      content:
        "Bonjour 👋 Je suis l'assistant KTP. Je vous aide à trouver une maison en Côte d'Ivoire (villes, quartiers, villages). Cliquez sur « Démarrer ».",
    },
  ]);
  const [results, setResults] = useState<Result[]>([]);
  const [loading, setLoading] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, results, open, options]);

  const filteredOptions = useMemo(() => {
    const q = filter.trim().toLowerCase();
    if (!q) return options;
    return options.filter((o) => o.toLowerCase().includes(q));
  }, [options, filter]);

  async function callApi(answer: string, currentStep: string, currentPrefs: Record<string, unknown>) {
    setLoading(true);
    setFilter("");
    try {
      const res = await fetch("/api/ia/cherche-maison", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ answer, step: currentStep, prefs: currentPrefs }),
      });
      const json = await res.json();
      if (json.prefs) setPrefs(json.prefs);
      if (json.step) setStep(json.step);
      if (Array.isArray(json.options)) setOptions(json.options);
      if (json.message) {
        setMessages((m) => [...m, { role: "assistant", content: String(json.message) }]);
      }
      if (json.question) {
        setMessages((m) => [...m, { role: "assistant", content: String(json.question) }]);
      }
      if (Array.isArray(json.results)) setResults(json.results);
    } catch {
      setMessages((m) => [
        ...m,
        { role: "assistant", content: "Connexion impossible. Réessayez ou ouvrez les annonces." },
      ]);
    } finally {
      setLoading(false);
    }
  }

  function start() {
    setOpen(true);
    setResults([]);
    setPrefs({});
    setStep("welcome");
    setOptions([]);
    setMessages([
      {
        role: "assistant",
        content: "Parfait. Quelques questions pour affiner (ville + quartier inclus).",
      },
    ]);
    void callApi("", "welcome", {});
  }

  function choose(opt: string) {
    if (loading) return;
    setMessages((m) => [...m, { role: "user", content: opt }]);
    setOptions([]);
    void callApi(opt, step, prefs);
  }

  function reset() {
    setResults([]);
    setPrefs({});
    setOptions([]);
    setStep("welcome");
    setMessages([
      {
        role: "assistant",
        content: "Nouvelle recherche. Répondez aux questions pour trouver d'autres biens.",
      },
    ]);
    void callApi("", "welcome", {});
  }

  const manyOptions = options.length > 12;

  return (
    <section className="relative py-10 sm:py-14">
      <div className="max-w-6xl mx-auto px-4">
        <div className="rounded-3xl border border-orange-100 bg-gradient-to-br from-white via-orange-50/40 to-amber-50/30 shadow-xl shadow-orange-500/5 overflow-hidden">
          <div className="p-5 sm:p-8 flex flex-col sm:flex-row sm:items-center gap-4 sm:gap-6">
            <div className="flex-1 min-w-0">
              <p className="text-xs font-semibold uppercase tracking-wider text-orange-600 mb-1">
                Assistant IA · public
              </p>
              <h2 className="text-xl sm:text-2xl font-bold text-slate-900">
                Vous cherchez une maison ?
              </h2>
              <p className="text-sm text-slate-600 mt-1.5">
                Questions guidées : location/achat, type, budget, <strong>ville</strong> puis{" "}
                <strong>quartier ou village</strong> partout en Côte d&apos;Ivoire — avec liens directs vers les fiches.
              </p>
            </div>
            <button
              type="button"
              onClick={start}
              className="shrink-0 rounded-2xl bg-gradient-to-r from-orange-500 to-amber-500 text-white font-semibold px-6 py-3 shadow-lg shadow-orange-500/25 hover:from-orange-600 hover:to-amber-600 transition"
            >
              {open ? "Relancer l'assistant" : "Démarrer avec l'IA"}
            </button>
          </div>

          {open ? (
            <div className="border-t border-orange-100/80 bg-white/80 backdrop-blur-sm">
              <div className="max-h-[520px] overflow-y-auto px-4 sm:px-6 py-4 space-y-3">
                {messages.map((m, i) => (
                  <div
                    key={i}
                    className={`max-w-[92%] sm:max-w-[80%] rounded-2xl px-3.5 py-2.5 text-sm whitespace-pre-wrap ${
                      m.role === "user"
                        ? "ml-auto bg-orange-500 text-white"
                        : "bg-slate-100 text-slate-800"
                    }`}
                  >
                    {m.content}
                  </div>
                ))}

                {options.length > 0 && !loading ? (
                  <div className="space-y-2 pt-1">
                    {manyOptions ? (
                      <input
                        className="w-full border border-slate-200 rounded-xl px-3 py-2 text-sm"
                        placeholder="Rechercher une ville, un quartier…"
                        value={filter}
                        onChange={(e) => setFilter(e.target.value)}
                      />
                    ) : null}
                    <div
                      className={`flex flex-wrap gap-2 ${
                        manyOptions ? "max-h-48 overflow-y-auto pr-1" : ""
                      }`}
                    >
                      {filteredOptions.map((o) => (
                        <button
                          key={o}
                          type="button"
                          onClick={() => choose(o)}
                          className="text-sm px-3.5 py-2 rounded-full border border-orange-200 bg-white text-slate-800 hover:bg-orange-50 hover:border-orange-400 transition font-medium"
                        >
                          {o}
                        </button>
                      ))}
                      {manyOptions && filteredOptions.length === 0 ? (
                        <p className="text-xs text-slate-400">Aucun résultat pour « {filter} »</p>
                      ) : null}
                    </div>
                  </div>
                ) : null}

                {loading ? <p className="text-xs text-slate-400">Recherche en cours…</p> : null}

                {results.length > 0 ? (
                  <div className="space-y-3 pt-2">
                    <div className="grid gap-3 sm:grid-cols-2">
                      {results.map((r) => (
                        <Link
                          key={r.id}
                          href={r.href}
                          className="group flex gap-3 rounded-2xl border border-slate-200 bg-white p-3 hover:border-orange-300 hover:shadow-md transition"
                        >
                          <div className="w-20 h-20 rounded-xl bg-slate-100 overflow-hidden shrink-0">
                            {r.cover_url ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={r.cover_url}
                                alt=""
                                className="w-full h-full object-cover group-hover:scale-105 transition"
                              />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center text-slate-300 text-xs">
                                KTP
                              </div>
                            )}
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="font-semibold text-slate-900 text-sm line-clamp-2 group-hover:text-orange-600">
                              {r.titre}
                            </p>
                            <p className="text-xs text-slate-500 truncate mt-0.5">{r.adresse}</p>
                            <p className="text-sm font-bold text-orange-600 mt-1">
                              {r.prix != null
                                ? `${r.prix.toLocaleString("fr-FR")} FCFA`
                                : "Prix sur demande"}
                            </p>
                            <span className="inline-block mt-1 text-[11px] font-medium text-blue-600">
                              Voir la fiche →
                            </span>
                          </div>
                        </Link>
                      ))}
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={reset}
                        className="text-sm px-4 py-2 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50"
                      >
                        Nouvelle recherche
                      </button>
                      <Link
                        href="/annonces"
                        className="text-sm px-4 py-2 rounded-xl bg-slate-900 text-white font-medium"
                      >
                        Toutes les annonces
                      </Link>
                    </div>
                  </div>
                ) : null}
                <div ref={endRef} />
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </section>
  );
}
