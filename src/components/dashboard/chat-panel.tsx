"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";

type Msg = {
  id: string;
  content?: string;
  sender_id?: string;
  sender_email?: string;
  recipient_id?: string;
  created_at?: string;
};
type User = { id: string; full_name?: string; email?: string };

export function ChatPanel({ me, meEmail }: { me: string; meEmail: string }) {
  const [users, setUsers] = useState<User[]>([]);
  const [peer, setPeer] = useState("");
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [text, setText] = useState("");
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(false);

  const loadMsgs = useCallback(async () => {
    const q = peer ? `?peer=${encodeURIComponent(peer)}` : "";
    const res = await fetch(`/api/messages${q}`);
    const json = await res.json();
    if (res.ok) setMsgs(json.messages || []);
  }, [peer]);

  useEffect(() => {
    fetch("/api/users/list")
      .then((r) => r.json())
      .then((j) => {
        const list = (j.users || []).filter((u: User) => u.id !== me);
        setUsers(list);
      })
      .catch(() => {});
  }, [me]);

  useEffect(() => {
    loadMsgs();
    const t = setInterval(loadMsgs, 4000);
    return () => clearInterval(t);
  }, [loadMsgs]);

  async function send(e: FormEvent) {
    e.preventDefault();
    if (!text.trim()) return;
    setLoading(true);
    setErr("");
    const res = await fetch("/api/messages", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ content: text.trim(), recipient_id: peer || null }),
    });
    const json = await res.json();
    setLoading(false);
    if (!res.ok) {
      setErr(json.error || "Envoi impossible");
      return;
    }
    setText("");
    loadMsgs();
  }

  return (
    <div className="grid lg:grid-cols-[240px_1fr] gap-4">
      <div className="rounded-2xl border bg-white p-3 max-h-[60vh] overflow-y-auto">
        <p className="text-xs font-medium text-slate-500 mb-2">Conversations</p>
        <button
          type="button"
          onClick={() => setPeer("")}
          className={`w-full text-left text-sm px-2 py-1.5 rounded-lg mb-1 ${!peer ? "bg-blue-50 text-blue-700" : "hover:bg-slate-50"}`}
        >
          Général
        </button>
        {users.map((u) => (
          <button
            key={u.id}
            type="button"
            onClick={() => setPeer(u.id)}
            className={`w-full text-left text-sm px-2 py-1.5 rounded-lg mb-1 ${peer === u.id ? "bg-blue-50 text-blue-700" : "hover:bg-slate-50"}`}
          >
            {u.full_name || u.email || u.id.slice(0, 8)}
          </button>
        ))}
      </div>

      <div className="space-y-3">
        <div className="rounded-2xl border bg-white p-4 max-h-[50vh] overflow-y-auto space-y-2 min-h-[200px]">
          {msgs.length === 0 ? (
            <p className="text-slate-500 text-sm">Aucun message. Écrivez le premier.</p>
          ) : (
            msgs.map((m) => {
              const mine = m.sender_id === me;
              return (
                <div
                  key={m.id}
                  className={`rounded-xl p-3 text-sm max-w-[85%] ${mine ? "ml-auto bg-blue-600 text-white" : "bg-slate-50 text-slate-800"}`}
                >
                  <p>{String(m.content || "")}</p>
                  <p className={`text-[10px] mt-1 ${mine ? "text-blue-100" : "text-slate-400"}`}>
                    {m.sender_email || "—"} · {String(m.created_at || "").slice(0, 16)}
                  </p>
                </div>
              );
            })
          )}
        </div>
        {err ? <p className="text-sm text-red-600">{err}</p> : null}
        <form onSubmit={send} className="flex gap-2">
          <input
            className="flex-1 border rounded-xl px-3 py-2"
            placeholder={peer ? `Message privé (${meEmail})…` : "Message général…"}
            value={text}
            onChange={(e) => setText(e.target.value)}
          />
          <button type="submit" disabled={loading} className="rounded-xl bg-blue-600 text-white px-4 py-2 text-sm font-medium">
            Envoyer
          </button>
        </form>
        <p className="text-[11px] text-slate-400">Actualisation automatique toutes les 4 s</p>
      </div>
    </div>
  );
}
