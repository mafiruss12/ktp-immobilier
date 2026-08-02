import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";

export async function POST(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Non autorisé" }, { status: 401 });

  const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).single();
  if (profile?.role !== "SUPER_ADMIN") {
    return NextResponse.json({ error: "Réservé au Super Admin" }, { status: 403 });
  }

  const body = await request.json();
  const { email, password, full_name, agent_code, phone } = body;

  const admin = createAdminClient();
  const { data: newUser, error } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { full_name, role: "AGENT", agent_code, phone },
  });

  if (error) return NextResponse.json({ error: error.message }, { status: 400 });

  // Ensure profile
  await admin.from("profiles").upsert({
    id: newUser.user.id,
    email,
    full_name,
    role: "AGENT",
    agent_code,
    phone: phone || null,
    is_active: true,
  });

  return NextResponse.json({ success: true, id: newUser.user.id });
}
