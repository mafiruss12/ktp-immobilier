import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";

export async function POST(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Connectez-vous pour demander une visite" }, { status: 401 });

  const { bien_id, date_souhaitee, notes_client } = await request.json();
  if (!bien_id) return NextResponse.json({ error: "bien_id requis" }, { status: 400 });

  const { data: visite, error } = await supabase.from("visites").insert({
    bien_id,
    client_id: user.id,
    status: "DEMANDE",
    date_souhaitee: date_souhaitee || null,
    notes_client: notes_client || null,
  }).select("id").single();

  if (error) return NextResponse.json({ error: error.message }, { status: 400 });

  // Notify all super admins
  const admin = createAdminClient();
  const { data: admins } = await admin.from("profiles").select("id").eq("role", "SUPER_ADMIN");
  if (admins?.length) {
    await admin.from("notifications").insert(
      admins.map((a) => ({
        user_id: a.id,
        title: "Nouvelle demande de visite",
        body: "Un client a demandé une visite. Attribuez un agent.",
        type: "visite",
        link: "/dashboard/visites",
      }))
    );
  }

  return NextResponse.json({ success: true, id: visite.id });
}
