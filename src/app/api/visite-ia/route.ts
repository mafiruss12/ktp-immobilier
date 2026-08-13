import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

/**
 * Relais chat visite → n8n (ou fallback local).
 * Env: N8N_VISITE_WEBHOOK_URL = URL production du webhook n8n
 */
export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { bien_id, session_id, message, history } = body || {};
    if (!message || typeof message !== "string") {
      return NextResponse.json({ error: "message requis" }, { status: 400 });
    }

    const supabase = await createClient();
    let bienMeta: Record<string, unknown> | null = null;
    if (bien_id) {
      const { data } = await supabase
        .from("biens")
        .select("id, titre, type, sous_type, transaction, prix, description")
        .eq("id", bien_id)
        .eq("status", "PUBLIE")
        .maybeSingle();
      // jamais d'adresse / proprio ici
      bienMeta = data;
    }

    // Log message (best-effort)
    try {
      await supabase.from("visite_ia_messages").insert({
        bien_id: bien_id || null,
        session_id: session_id || "anonymous",
        role: "user",
        content: message,
        meta: { bien: bienMeta },
      });
    } catch {
      /* table may not exist yet */
    }

    const webhook = process.env.N8N_VISITE_WEBHOOK_URL?.trim();
    if (webhook) {
      const res = await fetch(webhook, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          bien: bienMeta,
          session_id,
          message,
          history: history || [],
          source: "ktp-immobilier",
        }),
      });
      const data = await res.json().catch(() => ({}));
      const reply =
        data.reply ||
        data.message ||
        data.output ||
        data.text ||
        (typeof data === "string" ? data : null);

      if (reply) {
        try {
          await supabase.from("visite_ia_messages").insert({
            bien_id: bien_id || null,
            session_id: session_id || "anonymous",
            role: "assistant",
            content: String(reply),
          });
        } catch {
          /* */
        }
        return NextResponse.json({ reply: String(reply), source: "n8n" });
      }
    }

    // Fallback local (sans n8n) — collecte créneau + contact
    const lower = message.toLowerCase();
    let reply =
      "Parfait. Pour finaliser, précisez : 1) jour préféré 2) matin ou après-midi 3) nom complet 4) numéro WhatsApp (+225…).";
    if (/(lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche|\d{1,2}\/)/i.test(message)) {
      reply =
        "Créneau noté. Confirmez votre numéro WhatsApp (+225…) pour qu'un agent KTP valide la visite. La localisation exacte sera communiquée après confirmation.";
    }
    if (/(\+?225|\d{8,10})/.test(message.replace(/\s/g, ""))) {
      reply =
        "Merci. Votre demande est enregistrée. Un agent KTP vous contactera sur WhatsApp pour confirmer. À bientôt !";
    }
    if (lower.includes("annul")) {
      reply = "D'accord, la demande peut être annulée. Revenez quand vous voulez via « Demander une visite ».";
    }

    try {
      await supabase.from("visite_ia_messages").insert({
        bien_id: bien_id || null,
        session_id: session_id || "anonymous",
        role: "assistant",
        content: reply,
      });
    } catch {
      /* */
    }

    return NextResponse.json({ reply, source: webhook ? "n8n-empty" : "fallback" });
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : "Erreur serveur";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
