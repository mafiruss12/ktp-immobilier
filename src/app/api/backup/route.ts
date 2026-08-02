import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";

export async function GET() {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "Non autorisé" }, { status: 401 });

    const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).single();
    if (profile?.role !== "SUPER_ADMIN") {
      return NextResponse.json({ error: "Réservé au Super Admin" }, { status: 403 });
    }

    const admin = createAdminClient();
    const tables = [
      "profiles", "proprietaires", "biens", "photos_biens", "visites",
      "rapports_visites", "conversations", "messages", "notifications",
      "transactions", "commissions", "favoris", "journal_activites", "generations_ia",
    ] as const;

    const backup: Record<string, unknown> = {
      exported_at: new Date().toISOString(),
      project: "ktp-immobilier",
      version: "1.0",
      tables: {},
    };

    for (const table of tables) {
      const { data, error } = await admin.from(table).select("*");
      if (!error) {
        (backup.tables as Record<string, unknown>)[table] = data || [];
      } else {
        (backup.tables as Record<string, unknown>)[table] = { error: error.message };
      }
    }

    const body = JSON.stringify(backup, null, 2);
    return new NextResponse(body, {
      status: 200,
      headers: {
        "Content-Type": "application/json",
        "Content-Disposition": `attachment; filename="ktp-backup-${new Date().toISOString().slice(0, 10)}.json"`,
      },
    });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Erreur sauvegarde" }, { status: 500 });
  }
}
