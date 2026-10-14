/** Référentiel géographique Côte d'Ivoire pour filtres KTP Immobilier */
export const PAYS_DEFAUT = "Côte d'Ivoire";

export type VilleCI = {
  nom: string;
  quartiers: string[];
  villages?: string[];
};

/** Principales villes + quartiers / villages associés */
export const VILLES_CI: VilleCI[] = [
  {
    nom: "Abidjan",
    quartiers: [
      "Cocody", "Plateau", "Marcory", "Yopougon", "Abobo", "Adjamé",
      "Treichville", "Koumassi", "Port-Bouët", "Attécoubé", "Songon",
      "Bingerville", "Anyama", "Ebimpé", "Anyama-Ebimpé", "Riviera",
      "Angré", "Deux-Plateaux", "Zone 4", "Vridi", "Gonzagueville",
    ],
    villages: ["Akouédo", "Anono", "M'Pouto", "M'Badon"],
  },
  {
    nom: "Anyama",
    quartiers: ["Ebimpé", "Anyama centre", "Cocody-Anyama", "Plateau-Dokui"],
    villages: ["Ebimpé", "Ooyaa", "M'Battô"],
  },
  {
    nom: "Bouaké",
    quartiers: ["Commerce", "Air France", "Kennedy", "Belleville", "N'Gattakro", "Koko"],
    villages: ["Brobo", "Botro"],
  },
  {
    nom: "Yamoussoukro",
    quartiers: ["Habitat", "N'Zuessy", "Dioulakro", "Morofé", "Assabou"],
    villages: ["Kossou", "Toumodi"],
  },
  {
    nom: "San-Pédro",
    quartiers: ["Centre", "Bardot", "Séwéké", "Bardo"],
    villages: ["Grand-Béréby", "Tabou"],
  },
  {
    nom: "Korhogo",
    quartiers: ["Centre", "Résidentiel", "Petit Paris"],
    villages: ["Sinuho", "Karakoro"],
  },
  {
    nom: "Daloa",
    quartiers: ["Centre", "Tazibouo", "Orly"],
    villages: ["Vavoua", "Issia"],
  },
  {
    nom: "Man",
    quartiers: ["Centre", "Libreville", "Doyagouin"],
    villages: ["Biankouma", "Danané"],
  },
  {
    nom: "Gagnoa",
    quartiers: ["Centre", "Dioulabougou"],
    villages: ["Oumé", "Sinfra"],
  },
  {
    nom: "Abengourou",
    quartiers: ["Centre", "Residence"],
    villages: ["Agnibilékrou", "Bettié"],
  },
  {
    nom: "Grand-Bassam",
    quartiers: ["France", "Moossou", "Impérial"],
    villages: ["Modeste", "Azuretti"],
  },
  {
    nom: "Assinie",
    quartiers: ["Assinie-Mafia", "Assouindé"],
    villages: ["Kimoukro"],
  },
];

export function getVille(nom: string): VilleCI | undefined {
  return VILLES_CI.find((v) => v.nom.toLowerCase() === nom.toLowerCase());
}

export function matchLocalisation(
  text: string | null | undefined,
  opts: { ville?: string; quartier?: string; village?: string; pays?: string }
): boolean {
  const hay = (text || "").toLowerCase();
  if (opts.ville && !hay.includes(opts.ville.toLowerCase())) {
    // aussi accepter si le bien a des champs structurés ailleurs — ici texte libre
    return false;
  }
  if (opts.quartier && !hay.includes(opts.quartier.toLowerCase())) return false;
  if (opts.village && !hay.includes(opts.village.toLowerCase())) return false;
  if (opts.pays && opts.pays !== PAYS_DEFAUT) {
    if (!hay.includes(opts.pays.toLowerCase()) && !hay.includes("côte d'ivoire") && !hay.includes("cote d'ivoire")) {
      return false;
    }
  }
  return true;
}

export function formatLocalisation(parts: {
  pays?: string | null;
  ville?: string | null;
  quartier?: string | null;
  village?: string | null;
  adresse?: string | null;
}): string {
  const bits = [
    parts.quartier,
    parts.village,
    parts.ville,
    parts.pays || PAYS_DEFAUT,
  ].filter(Boolean);
  if (bits.length) return bits.join(" · ");
  return parts.adresse || "";
}
