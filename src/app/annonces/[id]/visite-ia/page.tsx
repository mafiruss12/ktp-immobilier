"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { BackButton } from "@/components/ui/back-button";
import { useParams } from "next/navigation";

type Msg = { role: "user" | "assistant"; content: string };

const QUICK = {
  start: ["Je veux visiter", "Plus d'infos sur le bien", "Quel est le loyer exact ?"],
  afterInterest: [
    "Je suis disponible demain matin",
    "Je suis disponible ce week-end",
    "Samedi à 10h",
  ],
};

export default function VisiteIaPage() {
  const params = useParams();
  const bienId = String(params?.id || "");
  const [bienTitle, setBienTitle] = useState("ce bien");
  const [sessionId] = useState(() => `s_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`);
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [slot, setSlot] = useState("");
  const [step, setStep] = useState<"chat" | "form" | "done">("chat");
  const [whatsappUrl, setWhatsappUrl] = useState("");
  const [chips, setChips] = useState<string[]>(QUICK.start);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading, step]);

  useEffect(() => {
    if (!bienId) return;
    fetch(`/api/biens/${bienId}`)
      .then((r) => r.json())
      .then((j) => {
        const t = j?.bien?.titre || j?.titre;
        if (t) setBienTitle(String(t));
        setMessages([
          {
            role: "assistant",
            content: `Bonjour 👋 Je suis **l'assistante KTP**, autonome pour organiser votre visite de « ${t || "ce bien"} ».

Je peux :
• répondre à vos questions sur le bien
• prendre votre nom, WhatsApp et créneau
• enregistrer la demande et vous ouvrir WhatsApp

Dites-moi ce que vous souhaitez, ou appuyez sur une suggestion.`,
          },
        ]);
      })
      .catch(() => {
        setMessages([
          {
            role: "assistant",
            content:
              "Bonjour 👋 Je suis l'assistante KTP. Indiquez vos disponibilités, votre nom et un numéro WhatsApp.",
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

  async function sendText(text: string) {
    const trimmed = text.trim();
    if (!trimmed || loading) return;
    setInput("");
    const next = [...messages, { role: "user" as const, content: trimmed }];
    setMessages(next);
    setLoading(true);
    setChips([]);
    try {
      const json = await callApi(trimmed, next);
      const reply =
        json.reply ||
        "Merci. Un conseiller KTP reviendra vers vous pour confirmer le créneau.";
      setMessages((m) => [...m, { role: "assistant", content: reply }]);
      if (json.extracted?.name) setName(String(json.extracted.name));
      if (json.extracted?.phone) setPhone(String(json.extracted.phone));
      if (json.extracted?.date_souhaitee) setSlot(String(json.extracted.date_souhaitee));

      const missing: string[] = Array.isArray(json.missing) ? json.missing : [];
      if (json.saved && json.whatsapp_url) {
        setWhatsappUrl(String(json.whatsapp_url));
        setStep("done");
        setChips([]);
      } else if (missing.length) {
        // suggestions autonomes selon ce qui manque
        const nextChips: string[] = [];
        if (missing.some((x) => /nom/i.test(x))) nextChips.push("Je m'appelle …");
        if (missing.some((x) => /whatsapp|numéro|telephone/i.test(x)))
          nextChips.push("Mon WhatsApp est 07…");
        if (missing.some((x) => /dispo|créneau|heure|jour/i.test(x)))
          nextChips.push(...QUICK.afterInterest);
        nextChips.push("Remplir le formulaire guidé");
        setChips(nextChips);
      } else {
        setChips(["Confirmer la visite", "Changer de créneau", "Remplir le formulaire guidé"]);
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
      setChips(["Remplir le formulaire guidé"]);
    } finally {
      setLoading(false);
    }
  }

  function onChip(c: string) {
    if (c === "Remplir le formulaire guidé") {
      setStep("form");
      return;
    }
    if (c.includes("…") || c.includes("07…")) {
      setInput(c.replace("…", "").replace("07…", "07"));
      return;
    }
    void sendText(c);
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
      <header className="sticky top-0 z-20 bg-white border-b border-slate-200 px-4 py-3 flex items-center justify-between gap-2">
        <BackButton fallbackHref={`/annonces/${bienId}`} label="Retour" />
        <div className="text-center min-w-0">
          <p className="font-semibold text-slate-900 text-sm">Assistante KTP</p>
          <p className="text-[11px] text-emerald-600 font-medium">● Autonome · en ligne</p>
        </div>
        <Link href={`/annonces/${bienId}`} className="text-sm text-slate-500">
          Fiche
        </Link>
      </header>

      <div className="bg-orange-50 border-b border-orange-100 px-4 py-2.5">
        <p className="text-xs text-orange-900 truncate">
          Visite : <span className="font-semibold">{bienTitle}</span>
        </p>
      </div>

      <div className="flex-1 overflow-y-auto px-3 sm:px-4 py-4 space-y-3 max-w-lg mx-auto w-full">
        {messages.map((m, i) => (
          <div
            key={i}
            className={`max-w-[90%] rounded-2xl px-3.5 py-2.5 text-sm whitespace-pre-wrap ${
              m.role === "user"
                ? "ml-auto bg-orange-500 text-white"
                : "bg-white border border-slate-200 text-slate-800 shadow-sm"
            }`}
          >
            {m.content.replace(/\*\*/g, "")}
          </div>
        ))}

        {chips.length > 0 && !loading && step === "chat" ? (
          <div className="flex flex-wrap gap-2 pt-1">
            {chips.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => onChip(c)}
                className="text-xs sm:text-sm px-3 py-2 rounded-full border border-orange-200 bg-white text-slate-800 hover:bg-orange-50 font-medium"
              >
                {c}
              </button>
            ))}
          </div>
        ) : null}

        {step === "form" ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3 shadow-sm">
            <p className="text-sm font-semibold text-slate-900">Formulaire guidé</p>
            <input
              className="w-full border rounded-xl px-3 py-2.5 text-sm"
              placeholder="Votre nom"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
            <input
              className="w-full border rounded-xl px-3 py-2.5 text-sm"
              placeholder="WhatsApp (ex: 0708091011)"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
            />
            <input
              className="w-full border rounded-xl px-3 py-2.5 text-sm"
              placeholder="Disponibilité (ex: samedi 10h)"
              value={slot}
              onChange={(e) => setSlot(e.target.value)}
            />
            <button
              type="button"
              onClick={() => void submitForm()}
              disabled={loading}
              className="w-full rounded-xl bg-orange-500 text-white font-semibold py-3 text-sm"
            >
              Envoyer la demande
            </button>
            <button
              type="button"
              onClick={() => setStep("chat")}
              className="w-full text-sm text-slate-500"
            >
              Revenir au chat
            </button>
          </div>
        ) : null}

        {step === "done" && whatsappUrl ? (
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="block text-center rounded-2xl bg-[#25D366] text-white font-semibold py-3.5 shadow-lg"
          >
            Continuer sur WhatsApp
          </a>
        ) : null}

        {loading ? (
          <p className="text-xs text-slate-400">L&apos;assistante réfléchit…</p>
        ) : null}
        <div ref={endRef} />
      </div>

      {step === "chat" ? (
        <div className="border-t bg-white p-3 flex gap-2 max-w-lg mx-auto w-full">
          <input
            className="flex-1 border border-slate-200 rounded-full px-4 py-2.5 text-sm"
            placeholder="Vos disponibilités, nom, téléphone…"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") void sendText(input);
            }}
          />
          <button
            type="button"
            onClick={() => void sendText(input)}
            disabled={loading}
            className="rounded-full bg-orange-500 text-white font-semibold px-5 py-2.5 text-sm"
          >
            Envoyer
          </button>
        </div>
      ) : null}
    </div>
  );
}
