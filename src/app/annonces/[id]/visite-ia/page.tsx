"use client";

import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";

type Msg = { role: "user" | "assistant"; content: string };

export default function VisiteIAPage() {
  const params = useParams();
  const router = useRouter();
  const bienId = String(params?.id || "");
  const [messages, setMessages] = useState<Msg[]>([
    {
      role: "assistant",
      content:
        "Bonjour 👋 Je suis l'assistant KTP. Je vais organiser votre visite. Indiquez vos disponibilités (jours / créneaux), votre nom et un numéro WhatsApp joignable.",
    },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [sessionId] = useState(() => {
    if (typeof crypto !== "undefined" && crypto.randomUUID) return crypto.randomUUID();
    return `sess_${Date.now()}`;
  });
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  async function send() {
    const text = input.trim();
    if (!text || loading) return;
    setInput("");
    const next = [...messages, { role: "user" as const, content: text }];
    setMessages(next);
    setLoading(true);
    try {
      const res = await fetch("/api/visite-ia", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          bien_id: bienId,
          session_id: sessionId,
          message: text,
          history: next.slice(-12),
        }),
      });
      const json = await res.json();
      const reply =
        json.reply ||
        json.message ||
        "Merci. Un conseiller KTP reviendra vers vous pour confirmer le créneau.";
      setMessages((m) => [...m, { role: "assistant", content: reply }]);
    } catch {
      setMessages((m) => [
        ...m,
        {
          role: "assistant",
          content:
            "Connexion temporairement indisponible. Réessayez ou contactez KTP via WhatsApp.",
        },
      ]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <header className="bg-white border-b sticky top-0 z-40">
        <div className="max-w-lg mx-auto px-4 h-14 flex items-center justify-between">
          <button type="button" onClick={() => router.back()} className="text-sm text-blue-700">
            ← Retour
          </button>
          <span className="font-semibold text-slate-900 text-sm">Organiser une visite</span>
          <Link href={`/annonces/${bienId}`} className="text-xs text-slate-500">
            Fiche
          </Link>
        </div>
      </header>

      <main className="flex-1 max-w-lg mx-auto w-full px-4 py-4 space-y-3 overflow-y-auto">
        {messages.map((m, i) => (
          <div
            key={i}
            className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed ${
              m.role === "user"
                ? "ml-auto bg-orange-500 text-white"
                : "bg-white border text-slate-800"
            }`}
          >
            {m.content}
          </div>
        ))}
        {loading && (
          <div className="bg-white border rounded-2xl px-3.5 py-2.5 text-sm text-slate-400 w-fit">
            L&apos;assistant rédige…
          </div>
        )}
        <div ref={endRef} />
      </main>

      <div className="border-t bg-white p-3">
        <div className="max-w-lg mx-auto flex gap-2">
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && send()}
            placeholder="Vos disponibilités, nom, téléphone…"
            className="flex-1 px-3 py-2.5 rounded-xl border text-sm outline-none focus:ring-2 focus:ring-orange-400"
          />
          <button
            type="button"
            onClick={send}
            disabled={loading}
            className="px-4 py-2.5 rounded-xl bg-orange-500 text-white text-sm font-medium disabled:opacity-50"
          >
            Envoyer
          </button>
        </div>
      </div>
    </div>
  );
}
