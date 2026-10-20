import { listCollection } from "@/lib/firebase/db";
import { UsersManager } from "@/components/dashboard/users-manager";

export const dynamic = "force-dynamic";

export default async function UtilisateursPage() {
  const users = await listCollection("profiles", 300);
  return (
    <div>
      <h1 className="text-2xl font-bold mb-1">Utilisateurs</h1>
      <p className="text-slate-500 text-sm mb-6">Créer, modifier les rôles, activer/désactiver, reset MDP, supprimer</p>
      <UsersManager
        initial={users.map((u) => ({
          id: String(u.id),
          email: u.email as string | undefined,
          full_name: u.full_name as string | undefined,
          role: u.role as string | undefined,
          is_active: u.is_active as boolean | undefined,
        }))}
      />
    </div>
  );
}
