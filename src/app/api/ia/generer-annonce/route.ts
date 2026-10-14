import { NextRequest, NextResponse } from "next/server";
import { requireFirebaseUser } from "@/lib/firebase/require-user";

function fallbackGenerate(input: {
  titre?: string;
  adresse?: string;
  type?: string;
  transaction?: string;
  prix?: number | string;
  notes?: string;
}) {
  const type = String(input.type || "MAISON").toLowerCase();
  const tx = String(input.transaction || "LOCATION").toUpperCase();
  const txLabel = tx === "VENTE" ? "à vendre" : "à louer";
  const lieu = input.adresse?.trim() || "Côte d'Ivoire";
  const prix =
    input.prix && Number(input.prix) > 0
      ? `${Number(input.prix).toLocaleString("fr-FR")} FCFA`
      : null;

  const titre =
    input.titre?.trim() ||
    `${type === "terrain" ? "Terrain" : "Maison"} ${txLabel} — ${lieu.split(",")[0]}`;

  const bullets = [
    `Bien immobilier ${txLabel}, situé à ${lieu}.`,
    type === "terrain"
      ? "Terrain adapté à un projet de construction ou d'investissement."
      : "Logement soigné, idéal pour une famille ou un usage professionnel selon configuration.",
    "Environnement accessible, proche des commodités du quartier.",
    prix ? `Prix indicatif : ${prix}.` : "Prix et conditions à confirmer lors de la visite.",
    "Contactez KTP Immobilier pour organiser une visite et obtenir plus de détails.",
  ];
  if (input.notes?.trim()) {
    bullets.splice(2, 0, input.notes.trim());
  }

  const description = bullets.join("\n\n");
  return { titre, description, analyse: "Texte généré automatiquement (mode local KTP)." };
}

async function callGemini(prompt: string, imageUrls: string[] = []) {
  const key =
    process.env.GEMINI_API_KEY ||
    process.env.GOOGLE_GENERATIVE_AI_API_KEY ||
    process.env.GOOGLE_AI_API_KEY ||
    "";
  if (!key) return null;

  const preferred = process.env.GEMINI_MODEL || "gemini-3.8-flash";
  const models = Array.from(
    new Set([preferred, "gemini-3.8-flash", "gemini-2.5-flash", "gemini-2.5-pro"])
  );
  const parts: Record<string, unknown>[] = [{ text: prompt }];

  for (const url of imageUrls.slice(0, 6)) {
    try {
      const imgRes = await fetch(url, { signal: AbortSignal.timeout(8000) });
      if (!imgRes.ok) continue;
      const ct = imgRes.headers.get("content-type") || "image/jpeg";
      if (!ct.startsWith("image/")) continue;
      const buf = Buffer.from(await imgRes.arrayBuffer());
      if (buf.length > 4 * 1024 * 1024) continue;
      parts.push({
        inline_data: {
          mime_type: ct.split(";")[0],
          data: buf.toString("base64"),
        },
      });
    } catch {
      /* ignore one image */
    }
  }

  for (const model of models) {
    try {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(key)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [{ role: "user", parts }],
            generationConfig: { temperature: 0.7, maxOutputTokens: 1024 },
          }),
        }
      );
      if (!res.ok) {
        const err = await res.text();
        console.error("gemini", model, res.status, err.slice(0, 200));
        continue;
      }
      const json = await res.json();
      const text =
        json?.candidates?.[0]?.content?.parts
          ?.map((p: { text?: string }) => p.text || "")
          .join("") || "";
      if (text.trim()) return text.trim();
    } catch (e) {
      console.error("gemini fetch", model, e);
    }
  }
  return null;
}

function parseAiJson(text: string) {
  try {
    const start = text.indexOf("{");
    const end = text.lastIndexOf("}");
    if (start >= 0 && end > start) {
      return JSON.parse(text.slice(start, end + 1));
    }
  } catch {
    /* ignore */
  }
  return null;
}

export async function POST(req: NextRequest) {
  const user = await requireFirebaseUser();
  if (!user) return NextResponse.json({ error: "Non authentifié" }, { status: 401 });

  const body = await req.json().catch(() => ({}));
  const titre = String(body.titre || "");
  const adresse = String(body.adresse || "");
  const type = String(body.type || "MAISON");
  const transaction = String(body.transaction || "LOCATION");
  const prix = body.prix;
  const notes = String(body.notes || body.description || "");
  const imageUrls: string[] = Array.isArray(body.image_urls)
    ? body.image_urls.map(String).filter(Boolean)
    : [];
  const videoUrl = body.video_url ? String(body.video_url) : "";

  const prompt = `Tu es un expert immobilier en Côte d'Ivoire (KTP Immobilier).
Analyse les informations et les photos fournies (si présentes) pour rédiger une annonce professionnelle.
Réponds UNIQUEMENT en JSON valide avec les clés :
{
  "titre": "titre accrocheur court",
  "description": "description complète en français, 3 à 6 courts paragraphes",
  "analyse": "ce que tu observes sur les photos/vidéo (état, pièces, standing, points forts)"
}
Contexte :
- Type: ${type}
- Transaction: ${transaction}
- Titre actuel: ${titre || "(vide)"}
- Adresse: ${adresse || "(non précisée)"}
- Prix: ${prix || "(non précisé)"}
- Notes: ${notes || "(aucune)"}
- Vidéo fournie: ${videoUrl ? "oui" : "non"}
- Nombre de photos: ${imageUrls.length}
Style: clair, commercial, honnête, adapté au marché ivoirien.`;

  let titreOut = "";
  let descriptionOut = "";
  let analyseOut = "";
  let source = "local";

  const geminiText = await callGemini(prompt, imageUrls);
  if (geminiText) {
    const parsed = parseAiJson(geminiText);
    if (parsed?.titre && parsed?.description) {
      titreOut = String(parsed.titre);
      descriptionOut = String(parsed.description);
      analyseOut = String(parsed.analyse || "");
      source = "gemini";
    } else {
      // texte libre
      descriptionOut = geminiText;
      titreOut = titre || `Bien ${transaction === "VENTE" ? "à vendre" : "à louer"}`;
      analyseOut = "Réponse IA (format libre).";
      source = "gemini";
    }
  }

  if (!descriptionOut) {
    const fb = fallbackGenerate({ titre, adresse, type, transaction, prix, notes });
    titreOut = fb.titre;
    descriptionOut = fb.description;
    analyseOut = fb.analyse + (imageUrls.length ? ` ${imageUrls.length} photo(s) associées.` : "");
    source = "local";
  }

  return NextResponse.json({
    ok: true,
    titre: titreOut,
    description: descriptionOut,
    analyse: analyseOut,
    annonce: descriptionOut,
    source,
  });
}
