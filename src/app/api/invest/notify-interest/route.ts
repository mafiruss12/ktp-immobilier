import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

/**
 * Notifie SUPER_ADMIN (in-app) + optionnellement n8n / retourne lien wa.me
 * Env optionnels:
 * - ADMIN_WHATSAPP = 22507XXXXXXXX
 * - N8N_INVEST_WEBHOOK_URL = webhook n8n
 */
export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const projetId = String(body.projet_id || "");
  const nom = String(body.nom || "Investisseur");
  const telephone = String(body.telephone || "").replace(/\D/g, "");
  const montant = body.montant;
  const email = String(body.email || "");

  const appUrl = process.env.NEXT_PUBLIC_APP_URL || "https://ktp-immobilier.vercel.app";
  const adminWa = (process.env.ADMIN_WHATSAPP || process.env.NEXT_PUBLIC_ADMIN_WHATSAPP || "").replace(
    /\D/g,
    ""
  );

  const text =
    `KTP Invest — Nouvel intérêt\n` +
    `Nom: ${nom}\n` +
    (telephone ? `Tél: +${telephone}\n` : "") +
    (email ? `Email: ${email}\n` : "") +
    (montant ? `Montant indicatif: ${Number(montant).toLocaleString("fr-FR")} FCFA\n` : "") +
    `Projet: ${appUrl}/invest/${projetId}\n` +
    `Admin: ${appUrl}/dashboard/invest`;

  const waLink = adminWa
    ? `https://wa.me/${adminWa}?text=${encodeURIComponent(text)}`
    : `https://wa.me/?text=${encodeURIComponent(text)}`;

  let notified = 0;
  try {
    const admin = createAdminClient();
    const { data: admins } = await admin.from("profiles").select("id, phone").eq("role", "SUPER_ADMIN");
    for (const a of admins || []) {
      await admin.from("notifications").insert({
        user_id: a.id,
        title: "Nouvel intérêt KTP Invest",
        body: `${nom}${montant ? ` — ${Number(montant).toLocaleString("fr-FR")} FCFA` : ""}`,
        type: "invest_interest",
        link: `/dashboard/invest`,
      });
      notified++;
    }

    // Optional n8n
    const webhook = process.env.N8N_INVEST_WEBHOOK_URL?.trim();
    if (webhook) {
      await fetch(webhook, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          event: "invest_interest",
          nom,
          telephone,
          email,
          montant,
          projet_id: projetId,
          text,
          wa_link: waLink,
        }),
      }).catch(() => null);
    }
  } catch (e) {
    return NextResponse.json(
      {
        error: e instanceof Error ? e.message : "notify failed",
        wa_link: waLink,
      },
      { status: 500 }
    );
  }

  return NextResponse.json({ ok: true, notified, wa_link: waLink });
}
