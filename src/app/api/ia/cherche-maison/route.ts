import { NextRequest, NextResponse } from "next/server";
import { listPublishedAnnonces, listCollection } from "@/lib/firebase/db";

type Prefs = {
  transaction?: string; // LOCATION | VENTE
  type?: string; // MAISON | APPARTEMENT | TERRAIN | STUDIO | VILLA
  budgetMax?: number;
  ville?: string;
  quartier?: string;
  piecesMin?: number;
};

type Step =
  | "welcome"
  | "transaction"
  | "type"
  | "budget"
  | "ville"
  | "results";

const QUESTIONS: Record<Exclude<Step, "results" | "welcome">, { text: string; options: string[] }> = {
  transaction: {
    text: "Vous souhaitez plutôt :",
    options: ["Louer", "Acheter"],
  },
  type: {
    text: "Quel type de bien cherchez-vous ?",
    options: ["Maison", "Appartement", "Studio", "Villa", "Terrain", "Peu importe"],
  },
  budget: {
    text: "Quel est votre budget maximum (FCFA) ?",
    options: ["100 000", "200 000", "500 000", "1 000 000", "5 000 000", "10 000 000+", "Pas de limite"],
  },
  ville: {
    text: "Dans quelle zone cherchez-vous ?",
    options: [
      "Abidjan",
      "Anyama",
      "Ebimpé",
      "Yamoussoukro",
      "Bouaké",
      "San-Pédro",
      "Toute la Côte d'Ivoire",
    ],
  },
};

function parseBudget(raw: string): number | undefined {
  const t = raw.toLowerCase().replace(/\s/g, "").replace(/\./g, "");
  if (t.includes("pasdelimit") || t.includes("importe")) return undefined;
  if (t.includes("10000000") || t.includes("10m") || t.includes("10+")) return 10_000_000;
  const n = Number(t.replace(/[^\d]/g, ""));
  return Number.isFinite(n) && n > 0 ? n : undefined;
}

function mapTransaction(raw: string): string | undefined {
  const t = raw.toLowerCase();
  if (t.includes("louer") || t.includes("location") || t.includes("loc")) return "LOCATION";
  if (t.includes("achet") || t.includes("vente") || t.includes("acheter")) return "VENTE";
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
    if (adresse.includes(prefs.quartier.toLowerCase())) score += 3;
  }
  return score;
}

function nextStep(prefs: Prefs): Step {
  if (!prefs.transaction) return "transaction";
  if (!prefs.type && prefs.type !== undefined) return "type";
  // type optional once answered "Peu importe" we set type key present as empty handled
  if (prefs.type === undefined && !("type" in prefs)) return "type";
  if (!("budgetMax" in prefs) && prefs.budgetMax === undefined) {
    // need flag - use a sentinel: if budget step not done
  }
  return "results";
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const prefs: Prefs = { ...(body.prefs || {}) };
    const answer = String(body.answer || "").trim();
    const stepIn = String(body.step || "welcome") as Step;

    // Apply answer to prefs
    if (stepIn === "transaction" && answer) {
      prefs.transaction = mapTransaction(answer) || prefs.transaction;
    } else if (stepIn === "type" && answer) {
      const t = mapType(answer);
      prefs.type = t; // may be undefined for "Peu importe"
      (prefs as Record<string, unknown>)._typeDone = true;
    } else if (stepIn === "budget" && answer) {
      prefs.budgetMax = parseBudget(answer);
      (prefs as Record<string, unknown>)._budgetDone = true;
    } else if (stepIn === "ville" && answer) {
      prefs.ville = answer;
      (prefs as Record<string, unknown>)._villeDone = true;
    }

    const flags = prefs as Prefs & {
      _typeDone?: boolean;
      _budgetDone?: boolean;
      _villeDone?: boolean;
    };

    let step: Step = "transaction";
    if (!prefs.transaction) step = "transaction";
    else if (!flags._typeDone) step = "type";
    else if (!flags._budgetDone) step = "budget";
    else if (!flags._villeDone) step = "ville";
    else step = "results";

    if (step !== "results") {
      const q = QUESTIONS[step as keyof typeof QUESTIONS];
      return NextResponse.json({
        ok: true,
        step,
        prefs,
        question: q.text,
        options: q.options,
        message:
          stepIn === "welcome"
            ? "Bonjour 👋 Je suis l'assistant KTP. Je vais vous poser quelques questions pour trouver les biens qui vous correspondent."
            : undefined,
        results: [],
      });
    }

    // Results
    let biens = await listPublishedAnnonces();
    if (!biens.length) {
      // fallback: all biens with PUBLIE filter already — try listCollection
      const all = await listCollection("biens", 100);
      biens = all.filter((b) => String(b.status) === "PUBLIE");
    }

    const ranked = biens
      .map((b) => ({ b, score: scoreBien(b, prefs) }))
      .filter((x) => x.score > 0)
      .sort((a, c) => c.score - a.score)
      .slice(0, 6);

    // if nothing matches well, still show top published
    const finalList =
      ranked.length > 0
        ? ranked
        : biens.slice(0, 6).map((b) => ({ b, score: 0 }));

    // cover photos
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

    return NextResponse.json({
      ok: true,
      step: "results",
      prefs,
      question: null,
      options: [],
      message:
        results.length > 0
          ? `Voici ${results.length} bien(s) qui correspondent à votre recherche (${summaryParts.join(" · ") || "vos critères"}). Cliquez pour voir la fiche.`
          : "Aucun bien publié ne correspond exactement. Élargissez les critères ou parcourez toutes les annonces.",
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
