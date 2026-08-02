import { createClient } from "@/lib/supabase/server";
import { AnnoncesClient } from "./annonces-client";

export default async function AnnoncesPubliquesPage() {
  const supabase = await createClient();
  const { data: biens } = await supabase
    .from("biens")
    .select("*, photos_biens(url, is_cover)")
    .eq("status", "PUBLIE")
    .order("published_at", { ascending: false });

  const { data: { user } } = await supabase.auth.getUser();
  let favorisIds: string[] = [];
  if (user) {
    const { data: fav } = await supabase.from("favoris").select("bien_id").eq("client_id", user.id);
    favorisIds = (fav || []).map((f) => f.bien_id);
  }

  return (
    <AnnoncesClient
      initialBiens={biens || []}
      favorisIds={favorisIds}
      isLoggedIn={!!user}
    />
  );
}
