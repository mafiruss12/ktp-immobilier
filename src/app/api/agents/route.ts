import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";

export async function POST(request: Request) {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json({ error: "Non autorisé. Reconnectez-vous." }, { status: 401 });
    }

    const { data: profile } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .single();

    if (profile?.role !== "SUPER_ADMIN") {
      return NextResponse.json({ error: "Réservé au Super Admin" }, { status: 403 });
    }

    const body = await request.json();
    const email = String(body.email || "").trim().toLowerCase();
    const password = String(body.password || "");
    const full_name = String(body.full_name || "").trim();
    const agent_code = String(body.agent_code || "").trim().toUpperCase();
    const phone = body.phone ? String(body.phone).trim() : null;

    if (!email || !password || !full_name || !agent_code) {
      return NextResponse.json({ error: "Tous les champs obligatoires doivent être remplis." }, { status: 400 });
    }
    if (password.length < 6) {
      return NextResponse.json({ error: "Mot de passe minimum 6 caractères." }, { status: 400 });
    }

    const admin = createAdminClient();

    // Check agent_code uniqueness
    const { data: existing } = await admin
      .from("profiles")
      .select("id")
      .eq("agent_code", agent_code)
      .maybeSingle();
    if (existing) {
      return NextResponse.json({ error: `Le code agent ${agent_code} est déjà utilisé.` }, { status: 400 });
    }

    const { data: newUser, error } = await admin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { full_name, role: "AGENT", agent_code, phone },
    });

    if (error) {
      const msg = error.message.includes("already been registered")
        ? "Cet email est déjà utilisé."
        : error.message;
      return NextResponse.json({ error: msg }, { status: 400 });
    }

    // Ensure profile is correct (trigger may have created it)
    const { error: profileError } = await admin.from("profiles").upsert({
      id: newUser.user.id,
      email,
      full_name,
      role: "AGENT",
      agent_code,
      phone,
      is_active: true,
    });

    if (profileError) {
      // User created but profile issue — still return success with warning
      console.error("Profile upsert error:", profileError);
    }

    return NextResponse.json({
      success: true,
      id: newUser.user.id,
      email,
      agent_code,
      message: `Agent ${agent_code} créé. Identifiants : ${email} / (mot de passe choisi)`,
    });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Erreur serveur lors de la création." }, { status: 500 });
  }
}

export async function GET() {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "Non autorisé" }, { status: 401 });

    const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).single();
    if (profile?.role !== "SUPER_ADMIN") {
      return NextResponse.json({ error: "Réservé au Super Admin" }, { status: 403 });
    }

    const { data } = await supabase
      .from("profiles")
      .select("id, full_name, email, agent_code, phone, is_active, created_at")
      .eq("role", "AGENT")
      .order("created_at", { ascending: false });

    return NextResponse.json({ agents: data || [] });
  } catch {
    return NextResponse.json({ error: "Erreur" }, { status: 500 });
  }
}
