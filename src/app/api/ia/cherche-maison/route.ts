import { NextRequest, NextResponse } from "next/server";
import { listPublishedAnnonces, listCollection } from "@/lib/firebase/db";
import { VILLES_CI, listVillesNoms, getVille } from "@/lib/locations-ci";

type Prefs = {
  transaction?: string;
  type?: string;
  budgetMax?: number;
  ville?: string;
  quartier?: string;
  _typeDone?: boolean;
  _budgetDone?: boolean;
  _villeDone?: boolean;
  _quartierDone?: boolean;
};

type Step =
  | "welcome"
  | "transaction"
  | "type"
  | "budget"
  | "ville"
  | "quartier"
  | "results";

const VILLE_OPTIONS = [
  ...listVillesNoms(),
  "Toute la Côte d'Ivoire",
];

function parseBudget(raw: string): number | undefined {
  const t = raw.toLowerCase().replace(/\s/g, "").replace(/\./g, "");
  if (t.includes("pasdelimit") || t.includes("importe") || t.includes("limite")) return undefined;
  if (t.includes("10000000") || t.includes("10m") || t.includes("10+")) return 10_000_000;
  const n = Number(t.replace(/[^\d]/g, ""));
  return Number.isFinite(n) && n > 0 ? n : undefined;
}

function mapTransaction(raw: string): string | undefined {
  const t = raw.toLowerCase();
  if (t.includes("louer") || t.includes("location") || t.includes("loc")) return "LOCATION";
  if (t.includes("achet") || t.includes("vente")) return "VENTE";
  return undefined;
}

function mapType(raw: string): string | undefined {
  const t = raw.toLowerCase();
  if (t.includes("importe")) return undefined;
  if (t.includes("appart")) return "APPARTEMENT";
  if (t.includes("studio")) return "STUDIO";
  if (t.includes("villa")) return "VILLA";
  if (t.includes("terrain")) return "TERRAIN";
  if (t.includes("maison")) return "MAISON";
  return undefined;
}

function scoreBien(b: Record<string, unknown>, prefs: Prefs): number {
  let score = 1;
  const tx = String(b.transaction || "").toUpperCase();
  const tp = String(b.type || "").toUpperCase();
  const adresse = `${b.adresse || ""} ${b.titre || ""} ${b.description || ""}`.toLowerCase();
  const prix = typeof b.prix === "number" ? b.prix : Number(b.prix) || 0;

  if (prefs.transaction) {
    if (tx === prefs.transaction) score += 5;
    else score -= 3;
  }
  if (prefs.type) {
    if (tp.includes(prefs.type) || prefs.type.includes(tp)) score += 4;
    else if (tp) score -= 1;
  }
  if (prefs.budgetMax != null && prefs.budgetMax > 0) {
    if (prix > 0 && prix <= prefs.budgetMax) score += 4;
    else if (prix > prefs.budgetMax) score -= 4;
  }
  if (prefs.ville) {
    const v = prefs.ville.toLowerCase();
    if (v.includes("toute") || v.includes("côte") || v.includes("cote")) score += 1;
    else if (adresse.includes(v)) score += 5;
    else score -= 2;
  }
  if (prefs.quartier) {
    const q = prefs.quartier.toLowerCase();
    if (q.includes("toute") || q.includes("importe") || q.includes("ville entière")) score += 1;
    else if (adresse.includes(q)) score += 4;
  }
  return score;
}

function quartierOptions(villeName?: string): string[] {
  if (!villeName || villeName.toLowerCase().includes("toute")) {
    return ["Toute la zone", "Peu importe"];
  }
  const ville = getVille(villeName);
  if (!ville) return ["Toute la ville", "Peu importe"];
  const opts = [
    "Toute la ville",
    ...ville.quartiers,
    ...(ville.villages || []).map((v) => `Village : ${v}`),
  ];
  // dedupe keep order
  return Array.from(new Set(opts));
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const prefs: Prefs = { ...(body.prefs || {}) };
    const answer = String(body.answer || "").trim();
    const stepIn = String(body.step || "welcome") as Step;

    if (stepIn === "transaction" && answer) {
      prefs.transaction = mapTransaction(answer) || prefs.transaction;
    } else if (stepIn === "type" && answer) {
      prefs.type = mapType(answer);
      prefs._typeDone = true;
    } else if (stepIn === "budget" && answer) {
      prefs.budgetMax = parseBudget(answer);
      prefs._budgetDone = true;
    } else if (stepIn === "ville" && answer) {
      prefs.ville = answer;
      prefs._villeDone = true;
    } else if (stepIn === "quartier" && answer) {
      const a = answer.replace(/^Village\s*:\s*/i, "").trim();
      prefs.quartier = a;
      prefs._quartierDone = true;
    }

    let step: Step = "transaction";
    if (!prefs.transaction) step = "transaction";
    else if (!prefs._typeDone) step = "type";
    else if (!prefs._budgetDone) step = "budget";
    else if (!prefs._villeDone) step = "ville";
    else if (!prefs._quartierDone) step = "quartier";
    else step = "results";

    if (step === "transaction") {
      return NextResponse.json({
        ok: true,
        step,
        prefs,
        question: "Vous souhaitez plutôt :",
        options: ["Louer", "Acheter"],
        message:
          stepIn === "welcome"
            ? "Bonjour 👋 Je suis l'assistant KTP. Je vais vous poser quelques questions (ville, quartier, budget) pour trouver les biens adaptés en Côte d'Ivoire."
            : undefined,
        results: [],
      });
    }
    if (step === "type") {
      return NextResponse.json({
        ok: true,
        step,
        prefs,
        question: "Quel type de bien cherchez-vous ?",
        options: ["Maison", "Appartement", "Studio", "Villa", "Terrain", "Peu importe"],
        results: [],
      });
    }
    if (step === "budget") {
      return NextResponse.json({
        ok: true,
        step,
        prefs,
        question: "Quel est votre budget maximum (FCFA) ?",
        options: [
          "100 000",
          "200 000",
          "500 000",
          "1 000 000",
          "5 000 000",
          "10 000 000+",
          "Pas de limite",
        ],
        results: [],
      });
    }
    if (step === "ville") {
      return NextResponse.json({
        ok: true,
        step,
        prefs,
        question: `Dans quelle ville / commune ? (${VILLES_CI.length} localités référencées)`,
        options: VILLE_OPTIONS,
        results: [],
      });
    }
    if (step === "quartier") {
      const opts = quartierOptions(prefs.ville);
      return NextResponse.json({
        ok: true,
        step,
        prefs,
        question: prefs.ville
          ? `Quel quartier ou village à ${prefs.ville} ?`
          : "Quel quartier ou village ?",
        options: opts,
        results: [],
      });
    }

    // results
    let biens = await listPublishedAnnonces();
    if (!biens.length) {
      const all = await listCollection("biens", 100);
      biens = all.filter((b) => String(b.status) === "PUBLIE");
    }

    const ranked = biens
      .map((b) => ({ b, score: scoreBien(b, prefs) }))
      .filter((x) => x.score > 0)
      .sort((a, c) => c.score - a.score)
      .slice(0, 8);

    const finalList =
      ranked.length > 0 ? ranked : biens.slice(0, 6).map((b) => ({ b, score: 0 }));

    const photos = await listCollection("photos_biens", 200);
    const results = finalList.map(({ b, score }) => {
      const id = String(b.id);
      const media = photos.filter((p) => String(p.bien_id) === id);
      const cover =
        String(b.cover_url || "") ||
        String(media.find((p) => String(p.type || "image") !== "video")?.url || "") ||
        "";
      return {
        id,
        titre: String(b.titre || "Bien"),
        adresse: String(b.adresse || ""),
        prix: typeof b.prix === "number" ? b.prix : Number(b.prix) || null,
        transaction: String(b.transaction || ""),
        type: String(b.type || ""),
        cover_url: cover,
        href: `/annonces/${id}`,
        score,
      };
    });

    const summaryParts: string[] = [];
    if (prefs.transaction === "LOCATION") summaryParts.push("location");
    if (prefs.transaction === "VENTE") summaryParts.push("achat");
    if (prefs.type) summaryParts.push(prefs.type.toLowerCase());
    if (prefs.budgetMax) summaryParts.push(`budget ≤ ${prefs.budgetMax.toLocaleString("fr-FR")} FCFA`);
    if (prefs.ville) summaryParts.push(prefs.ville);
    if (prefs.quartier) summaryParts.push(prefs.quartier);

    return NextResponse.json({
      ok: true,
      step: "results",
      prefs,
      question: null,
      options: [],
      message:
        results.length > 0
          ? `Voici ${results.length} bien(s) pour : ${summaryParts.join(" · ") || "vos critères"}. Cliquez pour ouvrir la fiche.`
          : "Aucun bien publié ne correspond exactement. Élargissez la zone ou le budget, ou parcourez toutes les annonces.",
      results,
    });
  } catch (e) {
    console.error("cherche-maison", e);
    return NextResponse.json(
      { ok: false, error: "Erreur assistant", results: [], step: "transaction" },
      { status: 500 }
    );
  }
}
