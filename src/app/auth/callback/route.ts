import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const next = searchParams.get("next") ?? "/dashboard";

  if (code) {
    const supabase = await createClient();
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);

    // Si connexion Google et pas encore de profil, en créer un (filet de sécurité)
    if (!error && data.user) {
      const { data: existing } = await supabase
        .from("profiles")
        .select("id")
        .eq("id", data.user.id)
        .maybeSingle();

      if (!existing) {
        const fullName =
          (data.user.user_metadata?.full_name as string) ||
          (data.user.user_metadata?.name as string) ||
          data.user.email ||
          "Utilisateur";
        await supabase.from("profiles").upsert({
          id: data.user.id,
          email: data.user.email,
          full_name: fullName,
          role: "CLIENT",
          avatar_url: (data.user.user_metadata?.avatar_url as string) || null,
        });
      }
    }
  }

  return NextResponse.redirect(`${origin}${next}`);
}
