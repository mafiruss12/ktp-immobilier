import { NextRequest, NextResponse } from "next/server";
import { getBien, createDocument } from "@/lib/firebase/db";

const WHATSAPP_KTP = process.env.NEXT_PUBLIC_KTP_WHATSAPP || "2250502012011";
const GEMINI_KEY = process.env.GEMINI_API_KEY || "";
const GEMINI_MODEL = process.env.GEMINI_MODEL || "gemini-2.0-flash";

type HistoryMsg = { role: string; content: string };

function normalizePhone(raw: string): string | null {
  const digits = raw.replace(/\D/g, "");
  if (digits.length === 10 && digits.startsWith("0")) return "225" + digits.slice(1);
  if (digits.length === 13 && digits.startsWith("225")) return digits;
  if (digits.length === 12 && digits.startsWith("225")) return digits;
  if (digits.length >= 8 && digits.length <= 14) return digits.startsWith("225") ? digits : "225" + digits.replace(/^0/, "");
  return null;
}

const NAME_BLACKLIST = [
  "assistant", "ktp", "bonjour", "merci", "disponible", "whatsapp", "visite",
  "indiqu", "organ", "finalis", "manque", "noté", "conseiller",
];

function isValidName(n: string | null): n is string {
  if (!n || n.length < 2 || n.length > 40) return false;
  const low = n.toLowerCase();
  if (NAME_BLACKLIST.some((b) => low.includes(b))) return false;
  if (/^l['']/.test(low)) return false;
  // au moins une lettre
  if (!/[A-Za-zÀ-ÿ]/.test(n)) return false;
  return true;
}

function extractFromText(text: string) {
  const phoneMatch = text.match(/(?:\+?225|0)?[0-9\s.\-]{8,14}/);
  let phone: string | null = null;
  if (phoneMatch) {
    const p = normalizePhone(phoneMatch[0]);
    // ignorer numéros trop courts / bruit
    if (p && p.replace(/\D/g, "").length >= 10) phone = p;
  }

  let name: string | null = null;
  const namePatterns = [
    /je\s+suis\s+([A-Za-zÀ-ÿ][A-Za-zÀ-ÿ\s\-']{1,40})/i,
    /(?:nom|je m'appelle|m'appelle)\s*[:\s]+([A-Za-zÀ-ÿ][A-Za-zÀ-ÿ\s\-']{1,40})/i,
  ];
  for (const re of namePatterns) {
    const m = text.match(re);
    if (m?.[1]) {
      const candidate = m[1]
        .replace(/\s+(et|mon|numéro|tel|téléphone|disponible|whatsapp).*/i, "")
        .trim();
      if (isValidName(candidate)) {
        name = candidate;
        break;
      }
    }
  }

  let dateHint: string | null = null;
  const dateMatch = text.match(
    /(?:dimanche|lundi|mardi|mercredi|jeudi|vendredi|samedi)?\s*\d{1,2}[\/\-.]\d{1,2}(?:[\/\-.]\d{2,4})?(?:\s*(?:à|a)\s*\d{1,2}h?\d{0,2})?/i
  );
  if (dateMatch) dateHint = dateMatch[0].trim();
  else {
    const slot = text.match(
      /(?:disponible|dispo)\s+(?:ce\s+)?([^.!?\n]{5,60})/i
    );
    if (slot) dateHint = slot[1].trim();
  }

  return { phone, name, dateHint };
}

async function geminiExtract(text: string, bienLabel: string) {
  if (!GEMINI_KEY) return null;
  try {
    const prompt = `Tu extrais les infos d'une demande de visite immobilière en Côte d'Ivoire.
Bien concerné: ${bienLabel}
Message client: """${text}"""
Réponds UNIQUEMENT en JSON strict:
{"name":"string|null","phone":"string|null","date_souhaitee":"string|null","confirmed":boolean,"reply":"message court pro en français qui confirme ce qui a été compris ou demande uniquement ce qui manque"}`;
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${GEMINI_KEY}`;
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        generationConfig: { temperature: 0.2, maxOutputTokens: 400 },
      }),
    });
    if (!res.ok) return null;
    const data = await res.json();
    const raw =
      data?.candidates?.[0]?.content?.parts?.map((p: { text?: string }) => p.text || "").join("") ||
      "";
    const jsonMatch = raw.match(/\{[\s\S]*\}/);
    if (!jsonMatch) return null;
    return JSON.parse(jsonMatch[0]) as {
      name?: string | null;
      phone?: string | null;
      date_souhaitee?: string | null;
      confirmed?: boolean;
      reply?: string;
    };
  } catch {
    return null;
  }
}

function buildWhatsAppUrl(payload: {
  bienTitre: string;
  name: string;
  phone: string;
  date: string;
  bienId: string;
}) {
  const body = [
    `Demande de visite KTP Immobilier`,
    `Bien: ${payload.bienTitre}`,
    `Lien: https://ktp-immobilier.vercel.app/annonces/${payload.bienId}`,
    `Client: ${payload.name}`,
    `WhatsApp client: ${payload.phone}`,
    `Créneau: ${payload.date}`,
  ].join("\n");
  return `https://wa.me/${WHATSAPP_KTP}?text=${encodeURIComponent(body)}`;
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const bienId = String(body.bien_id || "").trim();
    const message = String(body.message || "").trim();
    const history = (Array.isArray(body.history) ? body.history : []) as HistoryMsg[];
    const sessionId = String(body.session_id || "").trim();

    if (!bienId) {
      return NextResponse.json({ error: "bien_id requis" }, { status: 400 });
    }
    if (!message) {
      return NextResponse.json({ error: "message requis" }, { status: 400 });
    }

    const bien = await getBien(bienId);
    const bienTitre = String(bien?.titre || "Bien KTP");
    const bienAdresse = String(bien?.adresse || "");
    const bienLabel = `${bienTitre}${bienAdresse ? " — " + bienAdresse : ""}`;

    // Uniquement les messages UTILISATEUR (évite "Je suis l'assistant KTP")
    const userOnly = [
      ...history.filter((h) => h.role === "user").map((h) => h.content),
      message,
    ].join("\n");
    const allText = userOnly;
    const local = extractFromText(userOnly);
    const ai = await geminiExtract(userOnly, bienLabel);

    const rawName = (ai?.name || local.name || "").trim();
    const name = isValidName(rawName) ? rawName : local.name && isValidName(local.name) ? local.name : null;
    const phoneRaw = ai?.phone || local.phone;
    const phone = phoneRaw ? normalizePhone(String(phoneRaw)) || String(phoneRaw) : null;
    const dateSouhaitee = (ai?.date_souhaitee || local.dateHint || "").trim() || null;

    const missing: string[] = [];
    if (!name) missing.push("votre nom");
    if (!phone) missing.push("un numéro WhatsApp");
    if (!dateSouhaitee) missing.push("vos disponibilités (jour et heure)");

    let reply = "";
    let visiteId: string | null = null;
    let whatsappUrl: string | null = null;
    let saved = false;

    if (missing.length === 0 && name && phone && dateSouhaitee) {
      // Enregistrer la visite (public, sans auth)
      const now = new Date().toISOString();
      const row = await createDocument("visites", {
        bien_id: bienId,
        client_id: null,
        agent_id: null,
        status: "DEMANDE",
        date_souhaitee: dateSouhaitee,
        notes_client: allText.slice(0, 2000),
        client_name: name,
        client_phone: phone,
        session_id: sessionId || null,
        source: "visite-ia",
        created_at: now,
        updated_at: now,
      });
      visiteId = row?.id ? String(row.id) : null;
      saved = Boolean(visiteId);
      whatsappUrl = buildWhatsAppUrl({
        bienTitre,
        name,
        phone,
        date: dateSouhaitee,
        bienId,
      });

      reply =
        ai?.reply && !missing.length
          ? String(ai.reply)
          : `Parfait ${name} ✅\n\nRécapitulatif de votre demande :\n• Bien : ${bienTitre}\n• Créneau : ${dateSouhaitee}\n• Contact : ${phone}\n\nVotre demande est enregistrée. Un conseiller KTP vous recontactera. Vous pouvez aussi envoyer le récap sur WhatsApp.`;
    } else {
      const known: string[] = [];
      if (name) known.push(`Nom : ${name}`);
      if (phone) known.push(`Tél : ${phone}`);
      if (dateSouhaitee) known.push(`Créneau : ${dateSouhaitee}`);
      const knownBlock = known.length ? `\n\nDéjà noté :\n• ${known.join("\n• ")}` : "";
      reply =
        (ai?.reply && missing.length
          ? String(ai.reply)
          : `Merci. Pour finaliser la visite de « ${bienTitre} », il me manque encore : ${missing.join(", ")}.`) +
        knownBlock;
    }

    return NextResponse.json({
      ok: true,
      reply,
      extracted: { name, phone, date_souhaitee: dateSouhaitee },
      missing,
      saved,
      visite_id: visiteId,
      whatsapp_url: whatsappUrl,
      bien: { id: bienId, titre: bienTitre, adresse: bienAdresse },
    });
  } catch (e) {
    console.error("visite-ia", e);
    return NextResponse.json(
      {
        ok: false,
        reply:
          "Service temporairement indisponible. Réessayez ou contactez KTP sur WhatsApp.",
      },
      { status: 500 }
    );
  }
}
