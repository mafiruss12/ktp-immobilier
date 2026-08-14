import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { DEFAULT_DISCLAIMER, REQUIRED_RISK_CATEGORIES, slugify } from "@/lib/invest/regulatory";

export async function POST(req: NextRequest) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Auth" }, { status: 401 });

  const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).maybeSingle();
  if (profile?.role !== "SUPER_ADMIN" && profile?.role !== "AGENT") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await req.json().catch(() => ({}));
  const bienId = String(body.bien_id || "");
  if (!bienId) return NextResponse.json({ error: "bien_id requis" }, { status: 400 });

  const { data: bien } = await supabase.from("biens").select("*").eq("id", bienId).maybeSingle();
  if (!bien) return NextResponse.json({ error: "Bien introuvable" }, { status: 404 });

  const slug = slugify(bien.titre || "projet") + "-" + Date.now().toString(36);
  const { data: projet, error } = await supabase
    .from("projets_invest")
    .insert({
      titre: `Invest — ${bien.titre}`,
      description: bien.description,
      bien_id: bien.id,
      montant_cible: Number(bien.prix) || 0,
      status: "BROUILLON",
      slug,
      disclaimer: DEFAULT_DISCLAIMER,
      localisation_zone: bien.quartier || bien.ville || null,
      cover_url: null,
      created_by: user.id,
      risks_complete: false,
    })
    .select("id")
    .single();

  if (error || !projet) {
    return NextResponse.json({ error: error?.message || "Création échouée" }, { status: 500 });
  }

  await supabase.from("project_risks").upsert(
    REQUIRED_RISK_CATEGORIES.map((category) => ({
      projet_id: projet.id,
      category,
      description: "À compléter avant publication.",
      severity: "MOYEN",
    })),
    { onConflict: "projet_id,category" }
  );

  await supabase.from("audit_logs").insert({
    actor_id: user.id,
    action: "PROJECT_FROM_BIEN",
    entity_type: "projets_invest",
    entity_id: projet.id,
    new_value: { bien_id: bienId },
  });

  return NextResponse.json({ ok: true, projet_id: projet.id });
}
