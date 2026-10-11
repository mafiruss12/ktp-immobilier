import { listCollection } from "@/lib/firebase/db";

export const dynamic = "force-dynamic";

export default async function NotificationsPage() {
  const rows = await listCollection("notifications", 100);
  return (
    <div>
      <h1 className="text-2xl font-bold text-slate-900 mb-4">Notifications</h1>
      {rows.length === 0 ? (
        <p className="text-slate-500">Aucune notification.</p>
      ) : (
        <ul className="space-y-2">
          {rows.map((n) => (
            <li key={String(n.id)} className="rounded-xl border bg-white p-4">
              <p className="font-medium text-slate-900">{String(n.title || n.type || "Notification")}</p>
              <p className="text-sm text-slate-600 mt-1">{String(n.body || n.message || "")}</p>
              <p className="text-xs text-slate-400 mt-2">{String(n.created_at || "")}</p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
