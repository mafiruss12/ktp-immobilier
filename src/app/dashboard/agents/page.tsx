import { listCollection } from "@/lib/firebase/db";
import { AgentsManager } from "@/components/dashboard/agents-manager";

export const dynamic = "force-dynamic";

export default async function AgentsPage() {
  const profiles = await listCollection("profiles", 200);
  const agents = profiles.filter((p) => String(p.role) === "AGENT");
  return (
    <div>
      <h1 className="text-2xl font-bold text-slate-900 mb-1">Agents KTP</h1>
      <p className="text-slate-500 text-sm mb-6">Créer et consulter les agents</p>
      <AgentsManager
        initial={agents.map((a) => ({
          id: String(a.id),
          full_name: a.full_name as string | undefined,
          email: a.email as string | undefined,
          agent_code: a.agent_code as string | undefined,
          phone: a.phone as string | undefined,
          is_active: a.is_active as boolean | undefined,
        }))}
      />
    </div>
  );
}
