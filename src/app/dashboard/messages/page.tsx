"use client";

import { useEffect, useState, useRef, useCallback } from "react";
import { createClient } from "@/lib/supabase/client";
import { Send, MessageSquare, ArrowLeft, Plus, Search } from "lucide-react";
import { cn } from "@/lib/utils";

type Conversation = {
  id: string;
  visite_id: string | null;
  bien_id: string | null;
  client_id: string | null;
  agent_id: string | null;
  updated_at: string;
  biens?: { titre: string; adresse?: string } | null;
  client?: { full_name: string; email?: string } | null;
  agent?: { full_name: string; agent_code: string | null } | null;
};

type Message = {
  id: string;
  content: string;
  sender_id: string;
  created_at: string;
  is_read: boolean;
};

type Contact = {
  id: string;
  full_name: string;
  role: string;
  agent_code: string | null;
};

export default function ChatPage() {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [text, setText] = useState("");
  const [userId, setUserId] = useState("");
  const [role, setRole] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [search, setSearch] = useState("");
  const [mobileShowChat, setMobileShowChat] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  const channelRef = useRef<ReturnType<ReturnType<typeof createClient>["channel"]> | null>(null);

  const loadConversations = useCallback(async () => {
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    setUserId(user.id);

    const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).single();
    setRole(profile?.role || "CLIENT");

    const { data } = await supabase
      .from("conversations")
      .select("*, biens(titre, adresse), client:profiles!conversations_client_id_fkey(full_name, email), agent:profiles!conversations_agent_id_fkey(full_name, agent_code)")
      .order("updated_at", { ascending: false });

    setConversations((data as unknown as Conversation[]) || []);
    setLoading(false);
  }, []);

  async function loadMessages(convId: string) {
    const supabase = createClient();
    const { data } = await supabase
      .from("messages")
      .select("*")
      .eq("conversation_id", convId)
      .order("created_at", { ascending: true });
    setMessages(data || []);

    // Mark as read
    if (userId) {
      await supabase
        .from("messages")
        .update({ is_read: true })
        .eq("conversation_id", convId)
        .neq("sender_id", userId)
        .eq("is_read", false);
    }

    setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: "smooth" }), 80);
  }

  useEffect(() => {
    loadConversations();
    // Demander permission notifications navigateur
    if (typeof window !== "undefined" && "Notification" in window && Notification.permission === "default") {
      Notification.requestPermission().catch(() => {});
    }
  }, [loadConversations]);

  // Realtime subscription
  useEffect(() => {
    if (!selected) return;
    loadMessages(selected);

    const supabase = createClient();
    if (channelRef.current) {
      supabase.removeChannel(channelRef.current);
    }

    const channel = supabase
      .channel(`chat-${selected}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "messages",
          filter: `conversation_id=eq.${selected}`,
        },
        (payload) => {
          const msg = payload.new as Message;
          setMessages((prev) => {
            if (prev.some((m) => m.id === msg.id)) return prev;
            return [...prev, msg];
          });
          setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: "smooth" }), 50);
          // Notification navigateur si message d'un autre
          if (
            msg.sender_id !== userId &&
            typeof window !== "undefined" &&
            "Notification" in window &&
            Notification.permission === "granted" &&
            document.visibilityState === "hidden"
          ) {
            try {
              const n = new Notification("KTP Immobilier — Nouveau message", {
                body: msg.content.slice(0, 100),
                icon: "/favicon.ico",
                tag: `msg-${msg.id}`,
              });
              n.onclick = () => {
                window.focus();
                n.close();
              };
            } catch {}
          }
        }
      )
      .subscribe();

    channelRef.current = channel;

    return () => {
      supabase.removeChannel(channel);
    };
  }, [selected]);

  async function sendMessage(e?: React.FormEvent) {
    e?.preventDefault();
    if (!text.trim() || !selected || sending) return;
    setSending(true);
    const content = text.trim();
    setText("");
    const supabase = createClient();

    const { error } = await supabase.from("messages").insert({
      conversation_id: selected,
      sender_id: userId,
      content,
    });

    if (!error) {
      await supabase
        .from("conversations")
        .update({ updated_at: new Date().toISOString() })
        .eq("id", selected);
      // Email + ensure notification for recipient
      fetch("/api/messages/notify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ conversation_id: selected, content }),
      }).catch(() => {});
    } else {
      setText(content);
    }
    setSending(false);
  }

  async function openNewChat() {
    setShowNew(true);
    const supabase = createClient();
    let q = supabase.from("profiles").select("id, full_name, role, agent_code").eq("is_active", true);

    if (role === "CLIENT") {
      q = q.eq("role", "AGENT");
    } else if (role === "AGENT") {
      q = q.in("role", ["CLIENT", "SUPER_ADMIN"]);
    } else {
      q = q.in("role", ["AGENT", "CLIENT"]);
    }

    const { data } = await q.order("full_name");
    setContacts(data || []);
  }

  async function startConversation(contact: Contact) {
    const supabase = createClient();
    const isAgent = contact.role === "AGENT" || contact.role === "SUPER_ADMIN";
    const clientId = role === "CLIENT" ? userId : isAgent ? userId : contact.id;
    const agentId = role === "AGENT" || role === "SUPER_ADMIN"
      ? (isAgent && contact.id !== userId ? contact.id : userId)
      : contact.id;

    // Find existing conversation between these two
    const { data: existing } = await supabase
      .from("conversations")
      .select("id")
      .or(`and(client_id.eq.${clientId},agent_id.eq.${agentId}),and(client_id.eq.${agentId},agent_id.eq.${clientId})`)
      .limit(1);

    if (existing && existing.length > 0) {
      setSelected(existing[0].id);
      setShowNew(false);
      setMobileShowChat(true);
      return;
    }

    const { data: conv, error } = await supabase
      .from("conversations")
      .insert({
        client_id: role === "CLIENT" ? userId : (contact.role === "CLIENT" ? contact.id : userId),
        agent_id: role === "AGENT" || role === "SUPER_ADMIN"
          ? (contact.role === "AGENT" || contact.role === "SUPER_ADMIN" ? contact.id : userId)
          : contact.id,
        bien_id: null,
        visite_id: null,
      })
      .select("id")
      .single();

    if (error) {
      // Fallback: try with current user as client
      const { data: conv2 } = await supabase
        .from("conversations")
        .insert({
          client_id: userId,
          agent_id: contact.id,
        })
        .select("id")
        .single();
      if (conv2) {
        setSelected(conv2.id);
        setShowNew(false);
        setMobileShowChat(true);
        await loadConversations();
      }
      return;
    }

    if (conv) {
      setSelected(conv.id);
      setShowNew(false);
      setMobileShowChat(true);
      await loadConversations();
    }
  }

  function selectConv(id: string) {
    setSelected(id);
    setMobileShowChat(true);
  }

  const current = conversations.find((c) => c.id === selected);
  const otherName = current
    ? (current.client_id === userId
        ? (current.agent?.agent_code || current.agent?.full_name || "Agent")
        : (current.client?.full_name || "Client"))
    : "";

  const filteredConv = conversations.filter((c) => {
    if (!search) return true;
    const s = search.toLowerCase();
    return (
      c.biens?.titre?.toLowerCase().includes(s) ||
      c.client?.full_name?.toLowerCase().includes(s) ||
      c.agent?.full_name?.toLowerCase().includes(s) ||
      c.agent?.agent_code?.toLowerCase().includes(s)
    );
  });

  return (
    <div className="h-[calc(100vh-6.5rem)] lg:h-[calc(100vh-5rem)] flex flex-col">
      <div className="flex items-center justify-between mb-3 shrink-0">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 flex items-center gap-2">
            <MessageSquare className="w-6 h-6 text-blue-600" /> Chat
          </h1>
          <p className="text-slate-500 text-xs sm:text-sm">Échanges sécurisés sur la plateforme</p>
        </div>
        <button
          type="button"
          onClick={openNewChat}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-blue-600 text-white text-sm font-medium hover:bg-blue-700"
        >
          <Plus className="w-4 h-4" /> Nouveau
        </button>
      </div>

      <div className="flex-1 bg-white rounded-2xl border border-slate-200 overflow-hidden flex min-h-0">
        {/* Conversations list */}
        <div
          className={cn(
            "w-full sm:w-80 border-r border-slate-200 flex flex-col shrink-0",
            mobileShowChat ? "hidden sm:flex" : "flex"
          )}
        >
          <div className="p-3 border-b border-slate-100">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Rechercher..."
                className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-sm outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>

          <div className="flex-1 overflow-y-auto">
            {loading && <p className="p-6 text-sm text-slate-400 text-center">Chargement...</p>}
            {!loading && filteredConv.length === 0 && (
              <div className="p-6 text-center">
                <MessageSquare className="w-10 h-10 text-slate-300 mx-auto mb-2" />
                <p className="text-sm text-slate-500">Aucune conversation</p>
                <button type="button" onClick={openNewChat} className="mt-3 text-sm text-blue-600 font-medium">
                  Démarrer un chat
                </button>
              </div>
            )}
            {filteredConv.map((c) => {
              const name =
                c.client_id === userId
                  ? c.agent?.agent_code || c.agent?.full_name || "Agent"
                  : c.client?.full_name || "Client";
              const sub = c.biens?.titre || "Discussion";
              const active = selected === c.id;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => selectConv(c.id)}
                  className={cn(
                    "w-full text-left px-4 py-3 border-b border-slate-50 hover:bg-slate-50 transition flex gap-3",
                    active && "bg-blue-50"
                  )}
                >
                  <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-500 to-blue-700 text-white flex items-center justify-center text-sm font-bold shrink-0">
                    {name.charAt(0).toUpperCase()}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex justify-between gap-2">
                      <p className="font-medium text-sm text-slate-900 truncate">{name}</p>
                      <span className="text-[10px] text-slate-400 shrink-0">
                        {new Date(c.updated_at).toLocaleDateString("fr-FR", { day: "2-digit", month: "short" })}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 truncate">{sub}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Chat panel */}
        <div
          className={cn(
            "flex-1 flex flex-col min-w-0",
            !mobileShowChat ? "hidden sm:flex" : "flex"
          )}
        >
          {selected && current ? (
            <>
              <div className="px-3 sm:px-4 py-3 border-b border-slate-200 bg-slate-50 flex items-center gap-3">
                <button
                  type="button"
                  className="sm:hidden p-1.5 rounded-lg hover:bg-slate-200"
                  onClick={() => setMobileShowChat(false)}
                >
                  <ArrowLeft className="w-5 h-5" />
                </button>
                <div className="w-9 h-9 rounded-full bg-gradient-to-br from-blue-500 to-blue-700 text-white flex items-center justify-center text-sm font-bold">
                  {otherName.charAt(0).toUpperCase()}
                </div>
                <div className="min-w-0">
                  <p className="font-semibold text-sm text-slate-900 truncate">{otherName}</p>
                  <p className="text-xs text-slate-500 truncate">
                    {current.biens?.titre || "Conversation plateforme"}
                  </p>
                </div>
              </div>

              <div className="flex-1 overflow-y-auto p-3 sm:p-4 space-y-2 bg-slate-50/50">
                {messages.length === 0 && (
                  <p className="text-center text-sm text-slate-400 py-8">
                    Aucun message. Écrivez le premier !
                  </p>
                )}
                {messages.map((m, i) => {
                  const mine = m.sender_id === userId;
                  const showDate =
                    i === 0 ||
                    new Date(m.created_at).toDateString() !==
                      new Date(messages[i - 1].created_at).toDateString();
                  return (
                    <div key={m.id}>
                      {showDate && (
                        <p className="text-center text-[10px] text-slate-400 my-3">
                          {new Date(m.created_at).toLocaleDateString("fr-FR", {
                            weekday: "long",
                            day: "numeric",
                            month: "long",
                          })}
                        </p>
                      )}
                      <div className={cn("flex", mine ? "justify-end" : "justify-start")}>
                        <div
                          className={cn(
                            "max-w-[80%] sm:max-w-[70%] px-3.5 py-2 rounded-2xl text-sm shadow-sm",
                            mine
                              ? "bg-blue-600 text-white rounded-br-md"
                              : "bg-white text-slate-800 border border-slate-100 rounded-bl-md"
                          )}
                        >
                          <p className="whitespace-pre-wrap break-words">{m.content}</p>
                          <p
                            className={cn(
                              "text-[10px] mt-1",
                              mine ? "text-blue-200" : "text-slate-400"
                            )}
                          >
                            {new Date(m.created_at).toLocaleTimeString("fr-FR", {
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                          </p>
                        </div>
                      </div>
                    </div>
                  );
                })}
                <div ref={bottomRef} />
              </div>

              <form onSubmit={sendMessage} className="p-3 border-t border-slate-200 bg-white flex gap-2">
                <input
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  placeholder="Écrire un message..."
                  className="flex-1 px-4 py-2.5 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                  autoComplete="off"
                />
                <button
                  type="submit"
                  disabled={!text.trim() || sending}
                  className="px-4 py-2.5 rounded-xl bg-blue-600 text-white hover:bg-blue-700 transition disabled:opacity-50"
                >
                  <Send className="w-4 h-4" />
                </button>
              </form>
            </>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-slate-400 p-6">
              <MessageSquare className="w-12 h-12 mb-3 opacity-40" />
              <p className="text-sm">Sélectionnez une conversation</p>
              <button
                type="button"
                onClick={openNewChat}
                className="mt-4 text-sm text-blue-600 font-medium hover:underline"
              >
                Ou démarrer un nouveau chat
              </button>
            </div>
          )}
        </div>
      </div>

      {/* New chat modal */}
      {showNew && (
        <div className="fixed inset-0 z-[80] bg-black/40 flex items-end sm:items-center justify-center p-0 sm:p-4" onClick={() => setShowNew(false)}>
          <div
            className="bg-white rounded-t-2xl sm:rounded-2xl w-full sm:max-w-md max-h-[70vh] overflow-hidden shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-4 border-b flex items-center justify-between">
              <h3 className="font-semibold">Nouveau chat</h3>
              <button type="button" onClick={() => setShowNew(false)} className="text-slate-500 text-sm">Fermer</button>
            </div>
            <div className="overflow-y-auto max-h-[55vh]">
              {contacts.length === 0 && (
                <p className="p-6 text-sm text-slate-500 text-center">Aucun contact disponible</p>
              )}
              {contacts.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => startConversation(c)}
                  className="w-full text-left px-4 py-3 hover:bg-slate-50 border-b border-slate-50 flex items-center gap-3"
                >
                  <div className="w-10 h-10 rounded-full bg-slate-200 flex items-center justify-center font-bold text-slate-600">
                    {c.full_name.charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <p className="text-sm font-medium">{c.full_name}</p>
                    <p className="text-xs text-slate-500">
                      {c.agent_code || c.role}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
