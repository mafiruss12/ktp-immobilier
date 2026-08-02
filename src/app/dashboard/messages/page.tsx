"use client";

import { useEffect, useState, useRef } from "react";
import { createClient } from "@/lib/supabase/client";
import { Send } from "lucide-react";

type Conversation = {
  id: string;
  biens?: { titre: string } | null;
  client?: { full_name: string } | null;
  agent?: { full_name: string; agent_code: string } | null;
};

type Message = {
  id: string;
  content: string;
  sender_id: string;
  created_at: string;
};

export default function MessagesPage() {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [text, setText] = useState("");
  const [userId, setUserId] = useState("");
  const bottomRef = useRef<HTMLDivElement>(null);

  async function loadConversations() {
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    setUserId(user.id);

    const { data } = await supabase
      .from("conversations")
      .select("*, biens(titre), client:profiles!conversations_client_id_fkey(full_name), agent:profiles!conversations_agent_id_fkey(full_name, agent_code)")
      .order("updated_at", { ascending: false });
    setConversations((data as unknown as Conversation[]) || []);
  }

  async function loadMessages(convId: string) {
    const supabase = createClient();
    const { data } = await supabase
      .from("messages")
      .select("*")
      .eq("conversation_id", convId)
      .order("created_at", { ascending: true });
    setMessages(data || []);
    setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: "smooth" }), 100);
  }

  useEffect(() => { loadConversations(); }, []);
  useEffect(() => {
    if (selected) loadMessages(selected);
  }, [selected]);

  async function sendMessage(e: React.FormEvent) {
    e.preventDefault();
    if (!text.trim() || !selected) return;
    const supabase = createClient();
    await supabase.from("messages").insert({
      conversation_id: selected,
      sender_id: userId,
      content: text.trim(),
    });
    await supabase.from("conversations").update({ updated_at: new Date().toISOString() }).eq("id", selected);
    setText("");
    loadMessages(selected);
  }

  const current = conversations.find((c) => c.id === selected);

  return (
    <div>
      <h1 className="text-2xl font-bold text-slate-900 mb-6">Messagerie sécurisée</h1>
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden flex h-[calc(100vh-12rem)] min-h-[400px]">
        {/* List */}
        <div className="w-full sm:w-80 border-r border-slate-200 overflow-y-auto shrink-0">
          {conversations.length === 0 && (
            <p className="p-6 text-sm text-slate-500 text-center">Aucune conversation.</p>
          )}
          {conversations.map((c) => (
            <button
              key={c.id}
              onClick={() => setSelected(c.id)}
              className={`w-full text-left px-4 py-3 border-b border-slate-100 hover:bg-slate-50 transition ${selected === c.id ? "bg-blue-50" : ""}`}
            >
              <p className="font-medium text-sm text-slate-900 truncate">{c.biens?.titre || "Conversation"}</p>
              <p className="text-xs text-slate-500 truncate">
                {c.client?.full_name} ↔ {c.agent?.agent_code || c.agent?.full_name}
              </p>
            </button>
          ))}
        </div>

        {/* Chat */}
        <div className="flex-1 flex flex-col hidden sm:flex">
          {selected ? (
            <>
              <div className="px-4 py-3 border-b border-slate-200 bg-slate-50">
                <p className="font-medium text-sm">{current?.biens?.titre}</p>
              </div>
              <div className="flex-1 overflow-y-auto p-4 space-y-3">
                {messages.map((m) => (
                  <div key={m.id} className={`flex ${m.sender_id === userId ? "justify-end" : "justify-start"}`}>
                    <div className={`max-w-[70%] px-4 py-2.5 rounded-2xl text-sm ${
                      m.sender_id === userId
                        ? "bg-blue-600 text-white rounded-br-md"
                        : "bg-slate-100 text-slate-800 rounded-bl-md"
                    }`}>
                      {m.content}
                      <p className={`text-[10px] mt-1 ${m.sender_id === userId ? "text-blue-200" : "text-slate-400"}`}>
                        {new Date(m.created_at).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })}
                      </p>
                    </div>
                  </div>
                ))}
                <div ref={bottomRef} />
              </div>
              <form onSubmit={sendMessage} className="p-3 border-t border-slate-200 flex gap-2">
                <input
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  placeholder="Écrire un message..."
                  className="flex-1 px-4 py-2.5 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                />
                <button type="submit" className="px-4 py-2.5 rounded-xl bg-blue-600 text-white hover:bg-blue-700 transition">
                  <Send className="w-4 h-4" />
                </button>
              </form>
            </>
          ) : (
            <div className="flex-1 flex items-center justify-center text-slate-400 text-sm">
              Sélectionnez une conversation
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
