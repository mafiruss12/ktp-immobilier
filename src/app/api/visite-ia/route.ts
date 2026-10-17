import { NextRequest, NextResponse } from "next/server";
import { getBien, createDocument } from "@/lib/firebase/db";

const WHATSAPP_KTP = process.env.NEXT_PUBLIC_KTP_WHATSAPP || "2250502012011";
const GEMINI_KEY = process.env.GEMINI_API_KEY || process.env.GOOGLE_GENERATIVE_AI_API_KEY || "";
const GEMINI_MODEL = process.env.GEMINI_MODEL || "gemini-2.0-flash";

type HistoryMsg = { role: string; content: string };
type Extracted = {
  name: string | null;
  phone: string | null;
  date_souhaitee: string | null;
};

function normalizePhone(raw: string): string | null {
  const digits = raw.replace(/\D/g, "");
  if (!digits) return null;
  if (digits.length === 10 && digits.startsWith("0")) return "225" + digits.slice(1);
  if (digits.length === 8) return "225" + digits; // sans 0
  if (digits.startsWith("225") && digits.length >= 12) return digits.slice(0, 13);
  if (digits.length >= 10) return digits.startsWith("225") ? digits : "225" + digits.replace(/^0/, "");
  return null; // trop court (ex: "07" seul)
}

const NAME_BLACKLIST = [
  "assistant", "ktp", "bonjour", "merci", "disponible", "whatsapp", "visite",
  "indiquer", "organiser", "finaliser", "manque", "conseiller", "demain",
  "samedi", "dimanche", "lundi", "mardi", "week", "matin", "soir",
];

function isValidName(n: string | null): n is string {
  if (!n || n.length < 2 || n.length > 40) return false;
  const low = n.toLowerCase().trim();
  if (NAME_BLACKLIST.some((b) => low.includes(b))) return false;
  if (/^l['']/.test(low)) return false;
  if (!/[A-Za-zÀ-ÿ]{2,}/.test(n)) return false;
  if (/^\d+$/.test(n)) return false;
  return true;
}

/** Extraction locale robuste (nom / tél / créneau) */
function extractFromText(text: string): Extracted {
  let phone: string | null = null;
  // numéros CI typiques
  const phonePatterns = [
    /(?:\+?225|00\s*225)?[\s.\-]*([01]?\d[\s.\-]?\d{2}[\s.\-]?\d{2}[\s.\-]?\d{2}[\s.\-]?\d{2})/,
    /(?:whatsapp|tel|téléphone|numéro|numero)\s*(?:est|:)?\s*([0-9+\s.\-]{8,16})/i,
  ];
  for (const re of phonePatterns) {
    const m = text.match(re);
    if (m) {
      const p = normalizePhone(m[1] || m[0]);
      if (p && p.replace(/\D/g, "").length >= 12) {
        phone = p;
        break;
      }
    }
  }

  let name: string | null = null;
  const namePatterns = [
    /je\s+suis\s+([A-Za-zÀ-ÿ][A-Za-zÀ-ÿ\s\-']{1,30})/i,
    /(?:je\s+m['']?appelle|m['']?appelle|mon\s+nom\s+(?:est|:)|nom\s*[:=])\s*([A-Za-zÀ-ÿ][A-Za-zÀ-ÿ\s\-']{1,30})/i,
  ];
  for (const re of namePatterns) {
    const m = text.match(re);
    if (m?.[1]) {
      const candidate = m[1]
        .replace(/\s+(et|mon|numéro|tel|téléphone|disponible|whatsapp|je).*/i, "")
        .trim();
      if (isValidName(candidate)) {
        name = candidate;
        break;
      }
    }
  }

  let date_souhaitee: string | null = null;
  const slotPatterns = [
    /(?:lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche)\s*(?:prochain)?\s*(?:à|a)?\s*\d{1,2}\s*h\s*\d{0,2}/i,
    /(?:lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche)\s*(?:matin|soir|après-midi|apres-midi)?/i,
    /(?:demain|aujourd'hui|ce\s+week-?end|weekend)\s*(?:matin|soir|après-midi|a|à)?\s*\d{0,2}\s*h?\s*\d{0,2}/i,
    /(?:disponible|dispo)\s+(?:ce\s+)?([^.!?\n]{4,50})/i,
    /\d{1,2}[\/\-.]\d{1,2}(?:[\/\-.]\d{2,4})?\s*(?:à|a)?\s*\d{0,2}\s*h?\s*\d{0,2}/i,
    /à\s*\d{1,2}\s*h\s*\d{0,2}/i,
  ];
  for (const re of slotPatterns) {
    const m = text.match(re);
    if (m) {
      date_souhaitee = (m[1] || m[0]).trim();
      if (date_souhaitee.length >= 3) break;
      date_souhaitee = null;
    }
  }

  return { name, phone, date_souhaitee };
}

function mergeExtracted(...parts: Extracted[]): Extracted {
  const out: Extracted = { name: null, phone: null, date_souhaitee: null };
  for (const p of parts) {
    if (p.name && isValidName(p.name)) out.name = p.name;
    if (p.phone) out.phone = p.phone;
    if (p.date_souhaitee && p.date_souhaitee.length >= 3) out.date_souhaitee = p.date_souhaitee;
  }
  return out;
}

async function geminiTurn(opts: {
  bienTitre: string;
  bienAdresse: string;
  userText: string;
  history: HistoryMsg[];
  known: Extracted;
}): Promise<{ reply: string; extracted: Extracted } | null> {
  if (!GEMINI_KEY) return null;

  const historyLines = opts.history
    .filter((h) => h.content?.trim())
    .slice(-10)
    .map((h) => `${h.role === "user" ? "Client" : "Assistante"}: ${h.content}`)
    .join("\n");

  const knownStr = [
    opts.known.name ? `nom=${opts.known.name}` : null,
    opts.known.phone ? `tel=${opts.known.phone}` : null,
    opts.known.date_souhaitee ? `creneau=${opts.known.date_souhaitee}` : null,
  ]
    .filter(Boolean)
    .join(", ");

  const prompt = `Tu es l'assistante immobilière KTP (Côte d'Ivoire), autonome et pro.
Bien: « ${opts.bienTitre} » — ${opts.bienAdresse || "CI"}.

Objectif: collecter UNIQUEMENT (1) nom du client (2) numéro WhatsApp joignable (10 chiffres type 07XXXXXXXX) (3) créneau de visite (jour + heure).
Quand les 3 sont connus, confirme et dis que la demande est enregistrée.

Infos DÉJÀ connues (ne les redemande PAS): ${knownStr || "aucune"}.

Historique:
${historyLines || "(début)"}

Dernier message client: """${opts.userText}"""

Règles:
- Réponds en français, court (2 à 4 phrases max), naturel, PAS de liste robotique identique à chaque fois.
- Si le client donne un créneau (ex: "Samedi à 10h"), note-le et demande SEULEMENT ce qui manque.
- Si le numéro est incomplet (ex: "07"), demande le numéro complet.
- N'invente jamais un nom. N'utilise jamais "assistant KTP" comme nom client.
- Réponds UNIQUEMENT en JSON strict, sans markdown:
{"name":"string|null","phone":"string|null","date_souhaitee":"string|null","reply":"message à afficher au client"}`;

  try {
    const models = [GEMINI_MODEL, "gemini-2.0-flash", "gemini-1.5-flash", "gemini-1.5-flash-latest", "gemini-pro"];
    let data: Record<string, unknown> | null = null;
    let lastErr = "";
    for (const model of models) {
      try {
        const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${GEMINI_KEY}`;
        const res = await fetch(url, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [{ role: "user", parts: [{ text: prompt }] }],
            generationConfig: { temperature: 0.4, maxOutputTokens: 400 },
          }),
        });
        const bodyJson = (await res.json()) as Record<string, unknown>;
        if (!res.ok) {
          lastErr = JSON.stringify(bodyJson).slice(0, 200);
          continue;
        }
        data = bodyJson;
        break;
      } catch (err) {
        lastErr = String(err);
      }
    }
    if (!data && lastErr) console.error("gemini models failed", lastErr);
    if (!data) return null;

    const candidates = data.candidates as Array<{ content?: { parts?: Array<{ text?: string }> } }> | undefined;
    const text = candidates?.[0]?.content?.parts?.[0]?.text || "";
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (!jsonMatch) return null;
    const parsed = JSON.parse(jsonMatch[0]) as {
      name?: string | null;
      phone?: string | null;
      date_souhaitee?: string | null;
      reply?: string;
    };

    let phone: string | null = null;
    if (parsed.phone) phone = normalizePhone(String(parsed.phone));

    const name =
      parsed.name && isValidName(String(parsed.name).trim())
        ? String(parsed.name).trim()
        : null;

    return {
      reply: String(parsed.reply || "").trim() || "Je vous écoute.",
      extracted: {
        name,
        phone,
        date_souhaitee: parsed.date_souhaitee
          ? String(parsed.date_souhaitee).trim()
          : null,
      },
    };
  } catch (e) {
    console.error("geminiTurn", e);
    return null;
  }
}

function buildWhatsAppUrl(opts: {
  bienTitre: string;
  name: string;
  phone: string;
  date: string;
  bienId: string;
}) {
  const body = `Bonjour KTP, demande de visite :
• Bien : ${opts.bienTitre}
• Client : ${opts.name}
• WhatsApp : ${opts.phone}
• Créneau : ${opts.date}
• Réf : ${opts.bienId}`;
  return `https://wa.me/${WHATSAPP_KTP}?text=${encodeURIComponent(body)}`;
}

function progressiveReply(bienTitre: string, known: Extracted, missing: string[]): string {
  const ok: string[] = [];
  if (known.date_souhaitee) ok.push(`créneau « ${known.date_souhaitee} »`);
  if (known.name) ok.push(`nom ${known.name}`);
  if (known.phone) ok.push(`WhatsApp ${known.phone}`);

  if (ok.length && missing.length) {
    return `C'est noté pour ${ok.join(", ")} concernant « ${bienTitre} ». Il me manque encore : ${missing.join(", ")}.`;
  }
  if (missing.length === 3) {
    return `Avec plaisir pour « ${bienTitre} ». Indiquez-moi votre nom, votre numéro WhatsApp et un créneau (jour + heure).`;
  }
  return `Pour finaliser, j'ai encore besoin de : ${missing.join(", ")}.`;
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const bienId = String(body.bien_id || body.bienId || "").trim();
    const message = String(body.message || "").trim();
    const sessionId = String(body.session_id || "").trim();
    const history: HistoryMsg[] = Array.isArray(body.history) ? body.history : [];

    if (!bienId) {
      return NextResponse.json(
        { ok: false, reply: "Bien introuvable. Rouvrez la fiche annonce." },
        { status: 400 }
      );
    }
    if (!message) {
      return NextResponse.json({
        ok: true,
        reply: "Je vous écoute — nom, WhatsApp et créneau pour la visite.",
        extracted: { name: null, phone: null, date_souhaitee: null },
        missing: ["votre nom", "un numéro WhatsApp", "vos disponibilités (jour et heure)"],
        saved: false,
      });
    }

    const bien = await getBien(bienId);
    const bienTitre = String(bien?.titre || "ce bien");
    const bienAdresse = String(bien?.adresse || "");

    // 1) Extraction locale sur TOUS les messages utilisateur
    const userTexts = [
      ...history.filter((h) => h.role === "user").map((h) => String(h.content || "")),
      message,
    ];
    let known = mergeExtracted(...userTexts.map((t) => extractFromText(t)));

    // 2) Gemini (conversation réelle + extraction)
    const ai = await geminiTurn({
      bienTitre,
      bienAdresse,
      userText: message,
      history,
      known,
    });
    if (ai) {
      known = mergeExtracted(known, ai.extracted);
    }

    const missing: string[] = [];
    if (!known.name) missing.push("votre nom");
    if (!known.phone) missing.push("un numéro WhatsApp complet (ex: 0708091011)");
    if (!known.date_souhaitee) missing.push("un créneau (jour et heure)");

    let reply = "";
    let visiteId: string | null = null;
    let whatsappUrl: string | null = null;
    let saved = false;

    if (missing.length === 0 && known.name && known.phone && known.date_souhaitee) {
      const now = new Date().toISOString();
      try {
        const row = await createDocument("visites", {
          bien_id: bienId,
          client_id: null,
          agent_id: null,
          status: "DEMANDE",
          date_souhaitee: known.date_souhaitee,
          notes_client: userTexts.join("\n").slice(0, 2000),
          client_name: known.name,
          client_phone: known.phone,
          session_id: sessionId || null,
          source: "visite-ia",
          created_at: now,
          updated_at: now,
        });
        visiteId = row?.id ? String(row.id) : null;
        saved = Boolean(visiteId);
      } catch (e) {
        console.error("save visite", e);
      }

      whatsappUrl = buildWhatsAppUrl({
        bienTitre,
        name: known.name,
        phone: known.phone,
        date: known.date_souhaitee,
        bienId,
      });

      reply =
        ai?.reply && !ai.reply.toLowerCase().includes("manque")
          ? ai.reply
          : `Parfait ${known.name} ✅\n\nRécapitulatif :\n• Bien : ${bienTitre}\n• Créneau : ${known.date_souhaitee}\n• WhatsApp : ${known.phone}\n\nDemande enregistrée. Un conseiller KTP vous recontacte. Vous pouvez aussi envoyer le récap sur WhatsApp.`;
    } else {
      // Préférer la réponse Gemini si elle ne redemande pas ce qu'on a déjà
      if (ai?.reply) {
        const r = ai.reply;
        const wronglyAsksDate =
          known.date_souhaitee &&
          /disponibilit|créneau|creneau|jour et heure/i.test(r) &&
          !/noté|bien reçu|c'est noté|enregistr/i.test(r);
        const wronglyAsksName =
          known.name && /votre nom|comment vous appelez/i.test(r);
        if (wronglyAsksDate || wronglyAsksName) {
          reply = progressiveReply(bienTitre, known, missing);
        } else {
          reply = r;
        }
      } else {
        reply = progressiveReply(bienTitre, known, missing);
      }
    }

    return NextResponse.json({
      ok: true,
      reply,
      extracted: known,
      missing,
      saved,
      visite_id: visiteId,
      whatsapp_url: whatsappUrl,
      gemini: Boolean(ai),
      bien: { id: bienId, titre: bienTitre, adresse: bienAdresse },
    });
  } catch (e) {
    console.error("visite-ia", e);
    return NextResponse.json(
      {
        ok: false,
        reply:
          "Service temporairement indisponible. Réessayez ou contactez KTP sur WhatsApp au +225 05 02 01 20 11.",
      },
      { status: 500 }
    );
  }
}
