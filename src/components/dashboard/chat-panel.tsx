"use client";

import { FormEvent, useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Loader2, Send, Users, Home, X } from "lucide-react";

type Msg = {
  id: string;
  content?: string;
  sender_id?: string;
  sender_email?: string;
  recipient_id?: string | null;
  conversation_id?: string;
  bien_id?: string | null;
  bien_titre?: string | null;
  created_at?: string;
};

type Peer = { id: string; email?: string; full_name?: string; role?: string };

type BienInfo = {
  id?: string;
  titre?: string;
  prix?: number;
  ville?: string;
  owner_user_id?: string;
  created_by?: string;
  agent_id?: string;
};

export function ChatPanel({
  meUid,
  meEmail,
  initialPeerId = "",
  initialBienId = "",
}: {
  meUid: string;
  meEmail: string;
  initialPeerId?: string;
  initialBienId?: string;
}) {
  const [messages, setMessages] = useState<Msg[]>([]);
  const [peers, setPeers] = useState<Peer[]>([]);
  const [peerId, setPeerId] = useState(initialPeerId);
  const [bienId, setBienId] = useState(initialBienId);
  const [bien, setBien] = useState<BienInfo | null>(null);
  const [text, setText] = useState("");
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  const loadPeers = useCallback(async () => {
    try {
      const res = await fetch("/api/users/list", { credentials: "include" });
      const json = await res.json();
      if (res.ok) {
        const list = (json.users || json.profiles || []) as Peer[];
        setPeers(list.filter((u) => u.id && u.id !== meUid));
      }
    } catch {
      /* ignore */
    }
  }, [meUid]);

  const loadMessages = useCallback(async () => {
    try {
      const params = new URLSearchParams();
      if (peerId) params.set("peer", peerId);
      else params.set("conversation_id", "general");
      if (bienId) params.set("bien_id", bienId);
      const res = await fetch(`/api/messages?${params}`, { credentials: "include" });
      const json = await res.json();
      if (res.ok) {
        setMessages(json.messages || []);
        if (json.bien) setBien(json.bien as BienInfo);
        setErr("");
      } else {
        setErr(json.error || "Chargement impossible");
      }
    } catch {
      setErr("Erreur réseau");
    } finally {
      setLoading(false);
    }
  }, [peerId, bienId]);

  useEffect(() => {
    loadPeers();
  }, [loadPeers]);

  useEffect(() => {
    setLoading(true);
    loadMessages();
    const t = setInterval(loadMessages, 2500);
    return () => clearInterval(t);
  }, [loadMessages]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  async function send(e: FormEvent) {
    e.preventDefault();
    if (!text.trim()) return;
    setSending(true);
    setErr("");
    try {
      const res = await fetch("/api/messages", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          content: text.trim(),
          recipient_id: peerId || null,
          bien_id: bienId || null,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setErr(json.error || "Envoi impossible");
        setSending(false);
        return;
      }
      setText("");
      await loadMessages();
    } catch {
      setErr("Erreur réseau");
    }
    setSending(false);
  }

  function clearBienContext() {
    setBienId("");
    setBien(null);
    if (typeof window !== "undefined") {
      const u = new URL(window.location.href);
      u.searchParams.delete("bien_id");
      window.history.replaceState({}, "", u.pathname + u.search);
    }
  }

  const peerLabel =
    peers.find((p) => p.id === peerId)?.full_name ||
    peers.find((p) => p.id === peerId)?.email ||
    (peerId ? "Contact" : "Salon général");

  return (
    <div className="flex flex-col sm:flex-row gap-4 min-h-[420px]">
      {/* Liste contacts */}
      <aside className="sm:w-56 shrink-0 rounded-2xl border border-slate-200 bg-white p-3">
        <p className="text-xs font-semibold text-slate-500 uppercase mb-2 flex items-center gap-1">
          <Users className="w-3.5 h-3.5" /> Contacts
        </p>
        <button
          type="button"
          onClick={() => setPeerId("")}
          className={`w-full text-left text-sm rounded-lg px-2 py-2 mb-1 ${
            !peerId ? "bg-blue-50 text-blue-800 font-medium" : "hover:bg-slate-50"
          }`}
        >
          Salon général
        </button>
        <div className="max-h-48 sm:max-h-80 overflow-y-auto space-y-0.5">
          {peers.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setPeerId(p.id)}
              className={`w-full text-left text-sm rounded-lg px-2 py-2 truncate ${
                peerId === p.id ? "bg-blue-50 text-blue-800 font-medium" : "hover:bg-slate-50"
              }`}
            >
              {p.full_name || p.email || p.id.slice(0, 8)}
              {p.role ? (
                <span className="block text-[10px] text-slate-400">{p.role}</span>
              ) : null}
            </button>
          ))}
        </div>
      </aside>

      {/* Fil */}
      <div className="flex-1 flex flex-col rounded-2xl border border-slate-200 bg-white overflow-hidden min-h-[360px]">
        <div className="border-b border-slate-100 px-4 py-3">
          <p className="font-semibold text-slate-900 text-sm">{peerLabel}</p>
          {bienId || bien ? (
            <div className="mt-2 flex items-start gap-2 rounded-xl bg-orange-50 border border-orange-100 px-3 py-2">
              <Home className="w-4 h-4 text-orange-600 mt-0.5 shrink-0" />
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold text-orange-900 truncate">
                  Annonce : {bien?.titre || messages.find((m) => m.bien_titre)?.bien_titre || "…"}
                </p>
                {bien?.ville ? (
                  <p className="text-[11px] text-orange-700/80">{String(bien.ville)}</p>
                ) : null}
                <Link
                  href={`/annonces/${bienId || bien?.id}`}
                  className="text-[11px] text-orange-700 font-medium underline"
                >
                  Voir l&apos;annonce
                </Link>
              </div>
              <button type="button" onClick={clearBienContext} className="text-orange-600 p-1" aria-label="Retirer le contexte">
                <X className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <p className="text-xs text-slate-500 mt-0.5">
              Conversation libre — ouvrez une annonce et « Contacter » pour lier le message au bien.
            </p>
          )}
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-2 bg-slate-50/50">
          {loading ? (
            <div className="flex justify-center py-10 text-slate-400">
              <Loader2 className="w-6 h-6 animate-spin" />
            </div>
          ) : messages.length === 0 ? (
            <p className="text-center text-sm text-slate-400 py-10">
              Aucun message. Écrivez le premier.
            </p>
          ) : (
            messages.map((m) => {
              const mine = String(m.sender_id) === meUid;
              return (
                <div
                  key={m.id}
                  className={`flex ${mine ? "justify-end" : "justify-start"}`}
                >
                  <div
                    className={`max-w-[85%] rounded-2xl px-3.5 py-2 text-sm ${
                      mine
                        ? "bg-blue-600 text-white rounded-br-md"
                        : "bg-white border border-slate-200 text-slate-800 rounded-bl-md"
                    }`}
                  >
                    {!mine && m.sender_email ? (
                      <p className="text-[10px] opacity-70 mb-0.5">{m.sender_email}</p>
                    ) : null}
                    <p className="whitespace-pre-wrap break-words">{m.content}</p>
                    {m.created_at ? (
                      <p className={`text-[10px] mt-1 ${mine ? "text-blue-100" : "text-slate-400"}`}>
                        {new Date(m.created_at).toLocaleString("fr-FR", {
                          day: "2-digit",
                          month: "short",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </p>
                    ) : null}
                  </div>
                </div>
              );
            })
          )}
          <div ref={bottomRef} />
        </div>

        {err ? <p className="text-xs text-red-600 px-4 py-1">{err}</p> : null}

        <form onSubmit={send} className="border-t border-slate-100 p-3 flex gap-2">
          <input
            className="flex-1 rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-blue-500/30"
            placeholder={
              bienId
                ? "Votre message à propos de cette annonce…"
                : peerId
                  ? "Votre message privé…"
                  : "Message au salon général…"
            }
            value={text}
            onChange={(e) => setText(e.target.value)}
            disabled={sending}
          />
          <button
            type="submit"
            disabled={sending || !text.trim()}
            className="rounded-xl bg-blue-600 text-white px-4 py-2.5 disabled:opacity-50"
          >
            {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
          </button>
        </form>
      </div>
    </div>
  );
}
