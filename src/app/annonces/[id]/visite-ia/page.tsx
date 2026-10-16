"use client";

import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";

type Msg = { role: "user" | "assistant"; content: string };
type Step = "chat" | "form" | "done";

const QUICK_SLOTS = [
  "Aujourd'hui après-midi",
  "Demain matin",
  "Demain après-midi",
  "Ce week-end",
];

export default function VisiteIAPage() {
  const params = useParams();
  const router = useRouter();
  const bienId = String(params?.id || "");
  const [bienTitre, setBienTitre] = useState("ce bien");
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState<Step>("chat");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [slot, setSlot] = useState("");
  const [whatsappUrl, setWhatsappUrl] = useState<string | null>(null);
  const [sessionId] = useState(() => {
    if (typeof crypto !== "undefined" && crypto.randomUUID) return crypto.randomUUID();
    return `sess_${Date.now()}`;
  });
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, step]);

  useEffect(() => {
    if (!bienId) return;
    fetch(`/api/biens/${bienId}`)
      .then((r) => r.json())
      .then((j) => {
        const t = j?.bien?.titre || j?.titre;
        if (t) setBienTitre(String(t));
        setMessages([
          {
            role: "assistant",
            content: `Bonjour 👋 Je suis l'assistant KTP.\n\nBien concerné : « ${t || "cette annonce"} ».\n\nIndiquez vos disponibilités, votre nom et un numéro WhatsApp — ou utilisez le formulaire guidé ci-dessous.`,
          },
        ]);
      })
      .catch(() => {
        setMessages([
          {
            role: "assistant",
            content:
              "Bonjour 👋 Je suis l'assistant KTP. Indiquez vos disponibilités, votre nom et un numéro WhatsApp joignable.",
          },
        ]);
      });
  }, [bienId]);

  async function callApi(text: string, hist: Msg[]) {
    const res = await fetch("/api/visite-ia", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        bien_id: bienId,
        session_id: sessionId,
        message: text,
        history: hist.slice(-12),
      }),
    });
    return res.json();
  }

  async function send() {
    const text = input.trim();
    if (!text || loading) return;
    setInput("");
    const next = [...messages, { role: "user" as const, content: text }];
    setMessages(next);
    setLoading(true);
    try {
      const json = await callApi(text, next);
      const reply =
        json.reply ||
        "Merci. Un conseiller KTP reviendra vers vous pour confirmer le créneau.";
      setMessages((m) => [...m, { role: "assistant", content: reply }]);
      if (json.extracted?.name) setName(String(json.extracted.name));
      if (json.extracted?.phone) setPhone(String(json.extracted.phone));
      if (json.extracted?.date_souhaitee) setSlot(String(json.extracted.date_souhaitee));
      if (json.saved && json.whatsapp_url) {
        setWhatsappUrl(String(json.whatsapp_url));
        setStep("done");
      }
    } catch {
      setMessages((m) => [
        ...m,
        {
          role: "assistant",
          content:
            "Connexion temporairement indisponible. Utilisez le formulaire guidé ou WhatsApp.",
        },
      ]);
    } finally {
      setLoading(false);
    }
  }

  async function submitForm() {
    if (!name.trim() || !phone.trim() || !slot.trim() || loading) return;
    setLoading(true);
    const text = `Je suis ${name.trim()}, mon numéro est ${phone.trim()}, je suis disponible ${slot.trim()}.`;
    const next = [...messages, { role: "user" as const, content: text }];
    setMessages(next);
    try {
      const json = await callApi(text, next);
      const reply = json.reply || "Demande enregistrée.";
      setMessages((m) => [...m, { role: "assistant", content: reply }]);
      if (json.whatsapp_url) setWhatsappUrl(String(json.whatsapp_url));
      if (json.saved || json.whatsapp_url) setStep("done");
    } catch {
      setMessages((m) => [
        ...m,
        { role: "assistant", content: "Erreur d'envoi. Réessayez." },
      ]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <header className="bg-white border-b sticky top-0 z-40">
        <div className="max-w-lg mx-auto px-4 h-14 flex items-center justify-between">
          <button
            type="button"
            onClick={() => router.back()}
            className="text-sm text-blue-600"
          >
            ← Retour
          </button>
          <span className="font-semibold text-slate-900 text-sm">Organiser une visite</span>
          <Link href={`/annonces/${bienId}`} className="text-sm text-slate-500">
            Fiche
          </Link>
        </div>
      </header>

      {/* Contexte bien toujours visible */}
      <div className="bg-slate-900 text-white px-4 py-2.5 text-sm">
        <div className="max-w-lg mx-auto">
          <p className="text-xs text-slate-400">Bien concerné</p>
          <p className="font-medium truncate">{bienTitre}</p>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto max-w-lg mx-auto w-full px-4 py-4 space-y-3">
        {messages.map((m, i) => (
          <div
            key={i}
            className={`max-w-[90%] rounded-2xl px-3.5 py-2.5 text-sm whitespace-pre-wrap ${
              m.role === "user"
                ? "ml-auto bg-orange-500 text-white"
                : "bg-white border border-slate-200 text-slate-800"
            }`}
          >
            {m.content}
          </div>
        ))}
        {loading ? (
          <div className="text-xs text-slate-400">Assistant en cours…</div>
        ) : null}
        <div ref={endRef} />

        {step !== "done" ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3 shadow-sm">
            <div className="flex items-center justify-between">
              <p className="text-sm font-semibold text-slate-900">Formulaire guidé</p>
              <button
                type="button"
                className="text-xs text-blue-600"
                onClick={() => setStep(step === "form" ? "chat" : "form")}
              >
                {step === "form" ? "Masquer" : "Afficher"}
              </button>
            </div>
            {(step === "form" || step === "chat") && (
              <div className="space-y-2">
                <input
                  className="w-full border rounded-xl px-3 py-2 text-sm"
                  placeholder="Votre nom"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
                <input
                  className="w-full border rounded-xl px-3 py-2 text-sm"
                  placeholder="WhatsApp (ex. 05 02 01 20 11)"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  inputMode="tel"
                />
                <input
                  className="w-full border rounded-xl px-3 py-2 text-sm"
                  placeholder="Disponibilité (jour + heure)"
                  value={slot}
                  onChange={(e) => setSlot(e.target.value)}
                />
                <div className="flex flex-wrap gap-1.5">
                  {QUICK_SLOTS.map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => setSlot(q)}
                      className={`text-xs px-2.5 py-1 rounded-full border ${
                        slot === q
                          ? "bg-orange-500 text-white border-orange-500"
                          : "bg-slate-50 text-slate-600"
                      }`}
                    >
                      {q}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  disabled={loading || !name.trim() || !phone.trim() || !slot.trim()}
                  onClick={submitForm}
                  className="w-full rounded-xl bg-orange-500 text-white py-2.5 text-sm font-semibold disabled:opacity-50"
                >
                  Confirmer la demande de visite
                </button>
              </div>
            )}
          </div>
        ) : null}

        {step === "done" ? (
          <div className="rounded-2xl border border-green-200 bg-green-50 p-4 space-y-3">
            <p className="font-semibold text-green-800">Demande enregistrée ✅</p>
            <p className="text-sm text-green-900">
              {name && slot
                ? `${name} — créneau : ${slot}`
                : "Un conseiller KTP vous recontactera."}
            </p>
            {whatsappUrl ? (
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="block text-center rounded-xl bg-green-600 text-white py-2.5 text-sm font-semibold"
              >
                Envoyer aussi sur WhatsApp
              </a>
            ) : null}
            <Link
              href={`/annonces/${bienId}`}
              className="block text-center text-sm text-slate-600 underline"
            >
              Retour à la fiche
            </Link>
          </div>
        ) : null}
      </div>

      {step !== "done" ? (
        <div className="border-t bg-white p-3">
          <div className="max-w-lg mx-auto flex gap-2">
            <input
              className="flex-1 border rounded-full px-4 py-2.5 text-sm"
              placeholder="Vos disponibilités, nom, téléphone…"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && send()}
            />
            <button
              type="button"
              onClick={send}
              disabled={loading || !input.trim()}
              className="rounded-full bg-orange-500 text-white px-5 py-2.5 text-sm font-semibold disabled:opacity-50"
            >
              Envoyer
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
