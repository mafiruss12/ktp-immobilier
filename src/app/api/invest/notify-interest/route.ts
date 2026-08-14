import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

/** Notifie les SUPER_ADMIN d'un nouvel intérêt Invest. */
export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const projetId = String(body.projet_id || "");
  const nom = String(body.nom || "Investisseur");
  const montant = body.montant;

  try {
    const admin = createAdminClient();
    const { data: admins } = await admin
      .from("profiles")
      .select("id")
      .eq("role", "SUPER_ADMIN");
    const title = "Nouvel intérêt KTP Invest";
    const text = `${nom} a manifesté un intérêt${montant ? ` (${montant} FCFA)` : ""} sur le projet ${projetId.slice(0, 8)}…`;
    for (const a of admins || []) {
      await admin.from("notifications").insert({
        user_id: a.id,
        title,
        body: text,
        type: "invest_interest",
        link: `/dashboard/invest`,
      });
    }
    return NextResponse.json({ ok: true, notified: (admins || []).length });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "notify failed" },
      { status: 500 }
    );
  }
}
