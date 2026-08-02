import { createClient } from "@/lib/supabase/server";
import { formatPrice } from "@/lib/utils";
import Link from "next/link";
import { Plus, MapPin } from "lucide-react";
import { BiensClient } from "./biens-client";

const statusColors: Record<string, string> = {
  BROUILLON: "bg-slate-100 text-slate-700",
  EN_ATTENTE: "bg-orange-100 text-orange-700",
  VALIDE: "bg-blue-100 text-blue-700",
  PUBLIE: "bg-emerald-100 text-emerald-700",
  LOUE: "bg-violet-100 text-violet-700",
  VENDU: "bg-pink-100 text-pink-700",
  ARCHIVE: "bg-slate-100 text-slate-500",
};

export default async function BiensPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const { data: profile } = await supabase.from("profiles").select("role").eq("id", user!.id).single();
  const role = profile?.role || "CLIENT";

  let query = supabase
    .from("biens")
    .select("*, photos_biens(url, is_cover), profiles!biens_agent_id_fkey(full_name, agent_code)")
    .order("created_at", { ascending: false });

  if (role === "AGENT") {
    query = query.eq("agent_id", user!.id);
  }

  const { data: biens } = await query;

  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            {role === "AGENT" ? "Mes biens" : "Gestion des biens"}
          </h1>
          <p className="text-slate-500 text-sm mt-1">{biens?.length || 0} bien(s)</p>
        </div>
        {(role === "AGENT" || role === "SUPER_ADMIN") && (
          <Link
            href="/dashboard/biens/nouveau"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-medium hover:bg-blue-700 transition"
          >
            <Plus className="w-4 h-4" /> Ajouter un bien
          </Link>
        )}
      </div>

      <BiensClient
        biens={biens || []}
        role={role}
        statusColors={statusColors}
      />
    </div>
  );
}
