"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";

type Msg = {
  id: string;
  content?: string;
  body?: string;
  message?: string;
  sender_email?: string;
  created_at?: string;
};

export function ChatPanel({ initial, me }: { initial: Msg[]; me: string }) {
  const router = useRouter();
  const [text, setText] = useState("");
  const [msgs, setMsgs] = useState(initial);
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(false);

  async function send(e: FormEvent) {
    e.preventDefault();
    if (!text.trim()) return;
    setLoading(true);
    setErr("");
    const res = await fetch("/api/messages", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ content: text.trim() }),
    });
    const json = await res.json();
    setLoading(false);
    if (!res.ok) {
      setErr(json.error || "Envoi impossible");
      return;
    }
    setText("");
    if (json.message) {
      setMsgs((prev) => [...prev, json.message]);
    }
    router.refresh();
  }

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border bg-white p-4 max-h-[50vh] overflow-y-auto space-y-2">
        {msgs.length === 0 ? (
          <p className="text-slate-500 text-sm">Aucun message. Écrivez le premier.</p>
        ) : (
          msgs.map((m) => (
            <div key={m.id} className="rounded-xl bg-slate-50 p-3 text-sm">
              <p className="text-slate-800">{String(m.content || m.body || m.message || "")}</p>
              <p className="text-[11px] text-slate-400 mt-1">
                {m.sender_email || "—"} · {String(m.created_at || "").slice(0, 19)}
              </p>
            </div>
          ))
        )}
      </div>
      {err ? <p className="text-sm text-red-600">{err}</p> : null}
      <form onSubmit={send} className="flex gap-2">
        <input
          className="flex-1 border rounded-xl px-3 py-2"
          placeholder={`Message (${me})…`}
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
        <button type="submit" disabled={loading} className="rounded-xl bg-blue-600 text-white px-4 py-2 text-sm font-medium">
          Envoyer
        </button>
      </form>
    </div>
  );
}
