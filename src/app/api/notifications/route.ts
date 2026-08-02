import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";

export async function POST(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Non autorisé" }, { status: 401 });

  const { user_id, title, body, type, link } = await request.json();
  if (!user_id || !title) return NextResponse.json({ error: "user_id et title requis" }, { status: 400 });

  const admin = createAdminClient();
  const { error } = await admin.from("notifications").insert({
    user_id, title, body: body || null, type: type || "info", link: link || null,
  });

  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ success: true });
}
