import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";

async function requireAdmin() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;
  const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).single();
  if (profile?.role !== "SUPER_ADMIN") return null;
  return user;
}

export async function GET() {
  const adminUser = await requireAdmin();
  if (!adminUser) return NextResponse.json({ error: "Non autorisé" }, { status: 403 });

  const admin = createAdminClient();
  const { data: profiles } = await admin
    .from("profiles")
    .select("id, email, full_name, role, agent_code, is_active, phone, created_at")
    .order("created_at", { ascending: false });

  return NextResponse.json({ users: profiles || [] });
}

export async function PATCH(request: Request) {
  const adminUser = await requireAdmin();
  if (!adminUser) return NextResponse.json({ error: "Non autorisé" }, { status: 403 });

  const body = await request.json();
  const { user_id, password, email, full_name, is_active } = body;
  if (!user_id) return NextResponse.json({ error: "user_id requis" }, { status: 400 });

  const admin = createAdminClient();

  // Update auth user (email / password)
  const authUpdate: { email?: string; password?: string; email_confirm?: boolean } = {};
  if (password && String(password).length >= 6) authUpdate.password = String(password);
  if (email) {
    authUpdate.email = String(email).trim().toLowerCase();
    authUpdate.email_confirm = true;
  }

  if (Object.keys(authUpdate).length > 0) {
    const { error } = await admin.auth.admin.updateUserById(user_id, authUpdate);
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  }

  // Update profile
  const profileUpdate: Record<string, unknown> = {};
  if (email) profileUpdate.email = String(email).trim().toLowerCase();
  if (full_name) profileUpdate.full_name = full_name;
  if (typeof is_active === "boolean") profileUpdate.is_active = is_active;

  if (Object.keys(profileUpdate).length > 0) {
    const { error } = await admin.from("profiles").update(profileUpdate).eq("id", user_id);
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  }

  // Log
  await admin.from("journal_activites").insert({
    user_id: adminUser.id,
    action: "USER_UPDATED",
    entity_type: "user",
    entity_id: user_id,
    details: { fields: Object.keys({ ...authUpdate, ...profileUpdate }) },
  });

  return NextResponse.json({ success: true });
}
