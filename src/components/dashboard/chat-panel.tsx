"use client";

import { FormEvent, useCallback, useEffect, useRef, useState } from "react";
import { Loader2, Send, Users } from "lucide-react";

type Msg = {
  id: string;
  content?: string;
  sender_id?: string;
  sender_email?: string;
  recipient_id?: string | null;
  conversation_id?: string;
  created_at?: string;
};

type Peer = { id: string; email?: string; full_name?: string; role?: string };

export function ChatPanel({ meUid, meEmail }: { meUid: string; meEmail: string }) {
  const [messages, setMessages] = useState<Msg[]>([]);
  const [peers, setPeers] = useState<Peer[]>([]);
  const [peerId, setPeerId] = useState("");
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
      const q = peerId
        ? `?peer=${encodeURIComponent(peerId)}`
        : "?conversation_id=general";
      const res = await fetch(`/api/messages${q}`, { credentials: "include" });
      const json = await res.json();
      if (res.ok) {
        setMessages(json.messages || []);
        setErr("");
      } else {
        setErr(json.error || "Chargement impossible");
      }
    } catch {
      setErr("Erreur réseau");
    } finally {
      setLoading(false);
    }
  }, [peerId]);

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
          conversation_id: peerId ? undefined : "general",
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

  return (
    <div className="grid lg:grid-cols-[240px_1fr] gap-4 min-h-[480px]">
      <aside className="rounded-2xl border bg-white p-3">
        <p className="text-xs font-semibold text-slate-500 mb-2 flex items-center gap-1">
          <Users className="w-3.5 h-3.5" /> Conversations
        </p>
        <button
          type="button"
          onClick={() => setPeerId("")}
          className={`w-full text-left text-sm rounded-xl px-3 py-2 mb-1 ${
            !peerId ? "bg-blue-50 text-blue-700 font-medium" : "hover:bg-slate-50"
          }`}
        >
          Salon général
        </button>
        <div className="max-h-80 overflow-y-auto space-y-0.5">
          {peers.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setPeerId(p.id)}
              className={`w-full text-left text-sm rounded-xl px-3 py-2 ${
                peerId === p.id ? "bg-blue-50 text-blue-700 font-medium" : "hover:bg-slate-50"
              }`}
            >
              <span className="block truncate">{p.full_name || p.email || p.id.slice(0, 8)}</span>
              {p.role ? <span className="text-[10px] text-slate-400">{p.role}</span> : null}
            </button>
          ))}
          {peers.length === 0 ? (
            <p className="text-xs text-slate-400 px-2 py-3">Aucun autre utilisateur listé.</p>
          ) : null}
        </div>
      </aside>

      <div className="rounded-2xl border bg-white flex flex-col min-h-[480px]">
        <div className="border-b px-4 py-3 text-sm font-medium text-slate-700">
          {peerId
            ? `Privé · ${
                peers.find((p) => p.id === peerId)?.full_name ||
                peers.find((p) => p.id === peerId)?.email ||
                "utilisateur"
              }`
            : "Salon général"}
          <span className="ml-2 text-[10px] text-emerald-600 font-normal">• actualisation ~2,5 s</span>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-2">
          {loading ? (
            <p className="text-sm text-slate-400 flex items-center gap-2">
              <Loader2 className="w-4 h-4 animate-spin" /> Chargement…
            </p>
          ) : null}
          {err ? <p className="text-sm text-red-600">{err}</p> : null}
          {!loading && messages.length === 0 ? (
            <p className="text-sm text-slate-400 text-center py-10">Aucun message. Écrivez le premier.</p>
          ) : null}
          {messages.map((m) => {
            const mine = String(m.sender_id) === meUid;
            return (
              <div key={m.id} className={`flex ${mine ? "justify-end" : "justify-start"}`}>
                <div
                  className={`max-w-[80%] rounded-2xl px-3 py-2 text-sm ${
                    mine ? "bg-blue-600 text-white" : "bg-slate-100 text-slate-800"
                  }`}
                >
                  {!mine ? (
                    <p className="text-[10px] opacity-70 mb-0.5">{m.sender_email || "utilisateur"}</p>
                  ) : null}
                  <p className="whitespace-pre-wrap">{m.content}</p>
                  {m.created_at ? (
                    <p className={`text-[10px] mt-1 ${mine ? "text-blue-100" : "text-slate-400"}`}>
                      {new Date(m.created_at).toLocaleString("fr-FR")}
                    </p>
                  ) : null}
                </div>
              </div>
            );
          })}
          <div ref={bottomRef} />
        </div>

        <form onSubmit={send} className="border-t p-3 flex gap-2">
          <input
            className="flex-1 border rounded-xl px-3 py-2 text-sm"
            placeholder={peerId ? "Message privé…" : "Message au salon…"}
            value={text}
            onChange={(e) => setText(e.target.value)}
          />
          <button
            type="submit"
            disabled={sending || !text.trim()}
            className="rounded-xl bg-blue-600 text-white px-4 py-2 disabled:opacity-50 flex items-center gap-1"
          >
            {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
          </button>
        </form>
        <p className="text-[10px] text-slate-400 px-3 pb-2">Connecté : {meEmail}</p>
      </div>
    </div>
  );
}
