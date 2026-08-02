import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";

export async function POST(request: Request) {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "Non autorisé" }, { status: 401 });

    const { conversation_id, content, message_id } = await request.json();
    if (!conversation_id || !content) {
      return NextResponse.json({ error: "Données manquantes" }, { status: 400 });
    }

    const admin = createAdminClient();
    const { data: conv } = await admin
      .from("conversations")
      .select("client_id, agent_id")
      .eq("id", conversation_id)
      .single();

    if (!conv) return NextResponse.json({ error: "Conversation introuvable" }, { status: 404 });

    const recipients: string[] = [];
    if (conv.client_id && conv.client_id !== user.id) recipients.push(conv.client_id);
    if (conv.agent_id && conv.agent_id !== user.id) recipients.push(conv.agent_id);

    if (!recipients.length) {
      return NextResponse.json({ success: true, emailed: 0 });
    }

    const { data: sender } = await admin
      .from("profiles")
      .select("full_name, email")
      .eq("id", user.id)
      .single();

    const senderName = sender?.full_name || sender?.email || "Un utilisateur";
    const preview = String(content).slice(0, 200);
    const appUrl = process.env.NEXT_PUBLIC_APP_URL || "https://ktp-immobilier.vercel.app";

    let emailed = 0;

    for (const rid of recipients) {
      const { data: recipient } = await admin
        .from("profiles")
        .select("email, full_name")
        .eq("id", rid)
        .single();

      if (!recipient?.email) continue;

      const sent = await sendEmail({
        to: recipient.email,
        subject: `KTP Immobilier — Message de ${senderName}`,
        html: `
          <div style="font-family:system-ui,sans-serif;max-width:560px;margin:0 auto;padding:24px">
            <div style="background:#1e40af;color:#fff;padding:16px 20px;border-radius:12px 12px 0 0">
              <strong>KTP Immobilier</strong>
            </div>
            <div style="border:1px solid #e2e8f0;border-top:0;padding:20px;border-radius:0 0 12px 12px">
              <p>Bonjour ${recipient.full_name || ""},</p>
              <p><strong>${senderName}</strong> vous a envoyé un message :</p>
              <blockquote style="background:#f8fafc;border-left:4px solid #f97316;padding:12px 16px;margin:16px 0;color:#334155">
                ${escapeHtml(preview)}
              </blockquote>
              <p>
                <a href="${appUrl}/dashboard/messages"
                   style="display:inline-block;background:#f97316;color:#fff;text-decoration:none;padding:12px 20px;border-radius:10px;font-weight:600">
                  Ouvrir le chat
                </a>
              </p>
              <p style="color:#94a3b8;font-size:12px;margin-top:24px">
                Trouver. Visiter. S'installer. — Anyama-Ebimpé
              </p>
            </div>
          </div>
        `,
        text: `${senderName} vous a écrit :\n\n${preview}\n\nOuvrir : ${appUrl}/dashboard/messages`,
      });

      if (sent) emailed++;
    }

    return NextResponse.json({ success: true, emailed, message_id });
  } catch (e) {
    console.error("notify error", e);
    return NextResponse.json({ error: "Erreur notification" }, { status: 500 });
  }
}

function escapeHtml(s: string) {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

async function sendEmail(opts: {
  to: string;
  subject: string;
  html: string;
  text: string;
}): Promise<boolean> {
  const resendKey = process.env.RESEND_API_KEY;
  if (resendKey) {
    const from = process.env.RESEND_FROM || "KTP Immobilier <onboarding@resend.dev>";
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${resendKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from,
        to: [opts.to],
        subject: opts.subject,
        html: opts.html,
        text: opts.text,
      }),
    });
    if (!res.ok) {
      const t = await res.text();
      console.error("Resend error", t);
    }
    return res.ok;
  }

  console.log("[email-fallback] No RESEND_API_KEY — email not sent to", opts.to);
  return false;
}
