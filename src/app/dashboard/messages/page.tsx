import { listCollection } from "@/lib/firebase/db";

export const dynamic = "force-dynamic";

export default async function MessagesPage() {
  const messages = await listCollection("messages", 100);
  const conversations = await listCollection("conversations", 50);
  return (
    <div>
      <h1 className="text-2xl font-bold text-slate-900 mb-2">Chat</h1>
      <p className="text-slate-500 text-sm mb-4">
        {conversations.length} conversation(s) · {messages.length} message(s)
      </p>
      {messages.length === 0 ? (
        <p className="text-slate-500">Aucun message migrés.</p>
      ) : (
        <ul className="space-y-2">
          {messages.map((m) => (
            <li key={String(m.id)} className="rounded-xl border bg-white p-4">
              <p className="text-sm text-slate-800">{String(m.content || m.body || m.message || "—")}</p>
              <p className="text-xs text-slate-400 mt-2">{String(m.created_at || "")}</p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
