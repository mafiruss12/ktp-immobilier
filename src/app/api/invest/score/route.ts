import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { REQUIRED_RISK_CATEGORIES } from "@/lib/invest/regulatory";

/** Score de confiance heuristique (pas une certification légale). */
export async function POST(req: NextRequest) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Auth" }, { status: 401 });

  const { projet_id } = await req.json().catch(() => ({}));
  if (!projet_id) return NextResponse.json({ error: "projet_id" }, { status: 400 });

  const { data: p } = await supabase.from("projets_invest").select("*").eq("id", projet_id).maybeSingle();
  if (!p) return NextResponse.json({ error: "Introuvable" }, { status: 404 });

  const { data: risks } = await supabase.from("project_risks").select("description").eq("projet_id", projet_id);
  const { data: docs } = await supabase.from("project_documents").select("id").eq("projet_id", projet_id);
  const { count: interets } = await supabase
    .from("interets_invest")
    .select("*", { count: "exact", head: true })
    .eq("projet_id", projet_id);

  let score = 20;
  const reasons: string[] = ["Base 20"];

  const filled = (risks || []).filter(
    (r) => r.description && !String(r.description).includes("À compléter")
  ).length;
  if (filled >= REQUIRED_RISK_CATEGORIES.length) {
    score += 25;
    reasons.push("+25 risques complets");
  } else {
    score += Math.round((filled / REQUIRED_RISK_CATEGORIES.length) * 15);
    reasons.push(`+risques partiels (${filled})`);
  }

  const nDocs = (docs || []).length;
  if (nDocs >= 3) {
    score += 20;
    reasons.push("+20 documents (≥3)");
  } else if (nDocs > 0) {
    score += 10;
    reasons.push("+10 documents");
  }

  if (p.localisation_zone) {
    score += 5;
    reasons.push("+5 zone");
  }
  if (p.description && String(p.description).length > 80) {
    score += 10;
    reasons.push("+10 description");
  }
  if (p.cover_url) {
    score += 5;
    reasons.push("+5 couverture");
  }
  if (p.promoteur_nom) {
    score += 5;
    reasons.push("+5 promoteur");
  }
  if (Number(p.montant_cible) > 0) {
    score += 5;
    reasons.push("+5 budget");
  }
  if ((interets || 0) > 0) {
    score += 5;
    reasons.push("+5 intérêts reçus");
  }

  score = Math.min(100, Math.max(0, score));

  await supabase
    .from("projets_invest")
    .update({ confidence_score: score, updated_at: new Date().toISOString() })
    .eq("id", projet_id);

  await supabase.from("audit_logs").insert({
    actor_id: user.id,
    action: "SCORE_COMPUTED",
    entity_type: "projets_invest",
    entity_id: projet_id,
    new_value: { score, reasons },
  });

  return NextResponse.json({
    ok: true,
    score,
    reasons,
    disclaimer: "Score indicatif automatisé — ne constitue pas une validation juridique ou financière.",
  });
}
