/** Référentiel géographique Côte d'Ivoire — KTP Immobilier
 * Villes, communes, quartiers et villages les plus utilisés en immobilier.
 * Structure : région → villes → quartiers / villages
 */
export const PAYS_DEFAUT = "Côte d'Ivoire";

export type VilleCI = {
  nom: string;
  region?: string;
  quartiers: string[];
  villages?: string[];
};

export const REGIONS_CI = [
  "Abidjan",
  "Lagunes",
  "Comoé",
  "Lacs",
  "Sassandra-Marahoué",
  "Haut-Sassandra",
  "Gôh",
  "Lôh-Djiboua",
  "Belier",
  "Yamoussoukro",
  "Gbêkê",
  "Hambol",
  "Poro",
  "Tchologo",
  "Bagoué",
  "Worodougou",
  "Béré",
  "Kabadougou",
  "Folon",
  "Tonkpi",
  "Guémon",
  "Cavally",
  "San-Pédro",
  "Nawa",
  "Gbôklé",
  "Indénié-Djuablin",
  "Moronou",
  "Sud-Comoé",
  "Agnéby-Tiassa",
  "Mé",
  "Grands-Ponts",
] as const;

/** Catalogue complet des villes / communes pour filtres et assistant IA */
export const VILLES_CI: VilleCI[] = [
  // ——— District d'Abidjan ———
  {
    nom: "Abidjan",
    region: "Abidjan",
    quartiers: [
      "Plateau", "Cocody", "Cocody Angré", "Cocody Riviera", "Cocody Deux-Plateaux",
      "Cocody Ambassades", "Cocody Blockauss", "Cocody Danga", "Cocody Faya",
      "Yopougon", "Yopougon Sicogi", "Yopougon Selmer", "Yopougon Toits Rouges",
      "Yopougon Niangon", "Yopougon Gesco", "Yopougon Banco", "Yopougon Siporex",
      "Abobo", "Abobo Avocatier", "Abobo Baoulé", "Abobo Huberson", "Abobo Sagbé",
      "Abobo PK18", "Abobo Anonkoua", "Adjamé", "Adjamé Liberté", "Adjamé 220 Logements",
      "Marcory", "Marcory Zone 4", "Marcory Residence", "Marcory Anoumabo",
      "Treichville", "Koumassi", "Koumassi Remblais", "Port-Bouët", "Port-Bouët Vridi",
      "Port-Bouët Gonzagueville", "Port-Bouët Jean-Folly", "Attécoubé", "Attécoubé Locodjro",
      "Songon", "Bingerville", "Bingerville École de Police", "Bingerville Université",
    ],
    villages: ["Akouédo", "Anono", "M'Pouto", "M'Badon", "Abatta", "Blockhauss", "Bracodi"],
  },
  {
    nom: "Anyama",
    region: "Abidjan",
    quartiers: [
      "Anyama Centre", "Anyama Gare", "Anyama Mairie", "Plateau-Dokui",
      "Anyama Djibi", "Anyama Agboville road",
    ],
    villages: ["Ooyaa", "M'Battô", "Akébé", "Attinguié"],
  },
  {
    nom: "Ebimpé",
    region: "Abidjan",
    quartiers: [
      "Ebimpé Centre", "Ebimpé Nouveau Quartier", "Ebimpé Cité", "Ebimpé Route d'Anyama",
    ],
    villages: ["Ebimpé Village", "Azaguié-Ahoua"],
  },
  {
    nom: "Bingerville",
    region: "Abidjan",
    quartiers: ["Centre", "Université", "École de Police", "Eloka", "Battré"],
    villages: ["Adiapo-Doumé", "Akandjé", "Eloka-Bé"],
  },
  {
    nom: "Songon",
    region: "Abidjan",
    quartiers: ["Songon Centre", "Songon Kassemblé", "Songon Agban"],
    villages: ["Kassemblé", "Mené", "Niangon-Lokoa"],
  },
  {
    nom: "Brofodoumé",
    region: "Abidjan",
    quartiers: ["Centre"],
    villages: ["Akoupé-Zeudji", "Pété"],
  },

  // ——— Lagunes / Mé / Agnéby ———
  {
    nom: "Agboville",
    region: "Agnéby-Tiassa",
    quartiers: ["Centre", "Commerce", "Résidentiel", "Gare"],
    villages: ["Azaguié", "Rubino", "Céchi", "Grand-Morié"],
  },
  {
    nom: "Azaguié",
    region: "Agnéby-Tiassa",
    quartiers: ["Centre", "Gare"],
    villages: ["Azaguié-Ahoua", "Azaguié-Gare"],
  },
  {
    nom: "Dabou",
    region: "Grands-Ponts",
    quartiers: ["Centre", "N'Guessankro", "Akradio"],
    villages: ["Pass", "Opa", "Akradio", "Tourah"],
  },
  {
    nom: "Jacqueville",
    region: "Grands-Ponts",
    quartiers: ["Centre", "N'djem"],
    villages: ["Ahua", "Grand-Jack", "Taboth"],
  },
  {
    nom: "Tiassalé",
    region: "Agnéby-Tiassa",
    quartiers: ["Centre", "Sokrogbo"],
    villages: ["N'Douci", "Morokro", "Singrobo"],
  },
  {
    nom: "Adzopé",
    region: "Mé",
    quartiers: ["Centre", "Commerce"],
    villages: ["Afféry", "Agou", "Yakassé-Attobrou"],
  },
  {
    nom: "Akoupé",
    region: "Mé",
    quartiers: ["Centre"],
    villages: ["Afféry", "Bécouéfin"],
  },
  {
    nom: "Alépé",
    region: "Mé",
    quartiers: ["Centre"],
    villages: ["Oghlwapo", "Danguira"],
  },

  // ——— Sud-Comoé ———
  {
    nom: "Grand-Bassam",
    region: "Sud-Comoé",
    quartiers: ["France", "Moossou", "Impérial", "Quartier Phare", "Azuretti"],
    villages: ["Modeste", "Azuretti", "Mondoukou", "Vitré"],
  },
  {
    nom: "Aboisso",
    region: "Sud-Comoé",
    quartiers: ["Centre", "Commerce", "Résidentiel"],
    villages: ["Ayamé", "Maféré", "Yaou", "Kouakro"],
  },
  {
    nom: "Assinie",
    region: "Sud-Comoé",
    quartiers: ["Assinie-Mafia", "Assouindé", "Assinie Village"],
    villages: ["Kimoukro", "Assoindé", "Etuéboué"],
  },
  {
    nom: "Bonoua",
    region: "Sud-Comoé",
    quartiers: ["Centre", "Samo"],
    villages: ["Yaou", "Tchapea"],
  },

  // ——— Yamoussoukro & Lacs ———
  {
    nom: "Yamoussoukro",
    region: "Yamoussoukro",
    quartiers: [
      "Habitat", "N'Zuessy", "Dioulakro", "Morofé", "Assabou", "Kossou",
      "Quartier Fondation", "Millionnaire", "Kokrenou", "N'Gokro",
    ],
    villages: ["Kossou", "Toumodi", "Lolobo", "Didievi"],
  },
  {
    nom: "Toumodi",
    region: "Belier",
    quartiers: ["Centre", "Commerce"],
    villages: ["Djékanou", "Kokumbo"],
  },
  {
    nom: "Dimbokro",
    region: "N'Zi",
    quartiers: ["Centre", "Gare"],
    villages: ["Bocanda", "Kouadirokro"],
  },
  {
    nom: "Daoukro",
    region: "Iffou",
    quartiers: ["Centre"],
    villages: ["M'Bahiakro", "Prikro"],
  },
  {
    nom: "Bongouanou",
    region: "Moronou",
    quartiers: ["Centre"],
    villages: ["Arrah", "M'Batto"],
  },

  // ——— Bouaké / Gbêkê ———
  {
    nom: "Bouaké",
    region: "Gbêkê",
    quartiers: [
      "Commerce", "Air France", "Kennedy", "Belleville", "N'Gattakro", "Koko",
      "Dar-Es-Salam", "Zone Industrielle", "Ahougnansou", "Sokoura", "Broukro",
      "Dougouba", "Hypodrome", "Quartier Network",
    ],
    villages: ["Brobo", "Botro", "Béoumi", "Sakassou", "Ando-Kékrénou"],
  },
  {
    nom: "Katiola",
    region: "Hambol",
    quartiers: ["Centre", "Commerce"],
    villages: ["Niakaramandougou", "Fronan"],
  },
  {
    nom: "Dabakala",
    region: "Hambol",
    quartiers: ["Centre"],
    villages: ["Foumbolo", "Bassawa"],
  },

  // ——— Nord ———
  {
    nom: "Korhogo",
    region: "Poro",
    quartiers: [
      "Centre", "Résidentiel", "Petit Paris", "Soba", "Koko", "Delafosse",
      "Téguéré", "Air France",
    ],
    villages: ["Sinuho", "Karakoro", "Napié", "Komborodougou", "Sirasso"],
  },
  {
    nom: "Ferkessédougou",
    region: "Tchologo",
    quartiers: ["Centre", "Commerce", "Gare"],
    villages: ["Ouangolodougou", "Kong", "Togoniéré"],
  },
  {
    nom: "Boundoué",
    region: "Bagoué",
    quartiers: ["Centre"],
    villages: ["Tengrela", "Kouto"],
  },
  {
    nom: "Odienné",
    region: "Kabadougou",
    quartiers: ["Centre", "Commerce"],
    villages: ["Madinani", "Minignan", "Samatiguila"],
  },
  {
    nom: "Séguéla",
    region: "Worodougou",
    quartiers: ["Centre"],
    villages: ["Mankono", "Kani"],
  },
  {
    nom: "Mankono",
    region: "Béré",
    quartiers: ["Centre"],
    villages: ["Kounahiri", "Sarhala"],
  },

  // ——— Ouest ———
  {
    nom: "Man",
    region: "Tonkpi",
    quartiers: ["Centre", "Libreville", "Doyagouin", "Domoraud", "Commerce"],
    villages: ["Biankouma", "Danané", "Zouan-Hounien", "Sipilou", "Facobly"],
  },
  {
    nom: "Danané",
    region: "Tonkpi",
    quartiers: ["Centre"],
    villages: ["Zouan-Hounien", "Bin-Houyé"],
  },
  {
    nom: "Biankouma",
    region: "Tonkpi",
    quartiers: ["Centre"],
    villages: ["Gbangbégouiné", "Santa"],
  },
  {
    nom: "Duékoué",
    region: "Guémon",
    quartiers: ["Centre", "Commerce"],
    villages: ["Bangolo", "Facobly", "Kouibly"],
  },
  {
    nom: "Guiglo",
    region: "Cavally",
    quartiers: ["Centre"],
    villages: ["Bloléquin", "Toulépleu", "Taï"],
  },
  {
    nom: "Bangolo",
    region: "Guémon",
    quartiers: ["Centre"],
    villages: ["Zéo", "Gohouo"],
  },

  // ——— Centre-Ouest ———
  {
    nom: "Daloa",
    region: "Haut-Sassandra",
    quartiers: [
      "Centre", "Tazibouo", "Orly", "Commerce", "Lobia", "Gbokora",
      "Sapia", "Kennedy",
    ],
    villages: ["Vavoua", "Issia", "Zoukougbeu", "Bédy-Goazon"],
  },
  {
    nom: "Vavoua",
    region: "Haut-Sassandra",
    quartiers: ["Centre"],
    villages: ["Dania", "Séitifla"],
  },
  {
    nom: "Issia",
    region: "Haut-Sassandra",
    quartiers: ["Centre"],
    villages: ["Saïoua", "Nahio"],
  },
  {
    nom: "Gagnoa",
    region: "Gôh",
    quartiers: ["Centre", "Dioulabougou", "Commerce", "Baoulé"],
    villages: ["Oumé", "Sinfra", "Bayota", "Gnagbodougnoa"],
  },
  {
    nom: "Oumé",
    region: "Gôh",
    quartiers: ["Centre"],
    villages: ["Guepie", "Tonla"],
  },
  {
    nom: "Sinfra",
    region: "Marahoué",
    quartiers: ["Centre"],
    villages: ["Kounahiri", "Kononfla"],
  },
  {
    nom: "Bouaflé",
    region: "Marahoué",
    quartiers: ["Centre", "Commerce"],
    villages: ["Zuénoula", "Pakouabo"],
  },
  {
    nom: "Zuénoula",
    region: "Marahoué",
    quartiers: ["Centre"],
    villages: ["Gohitafla", "Iriéfla"],
  },
  {
    nom: "Divo",
    region: "Lôh-Djiboua",
    quartiers: ["Centre", "Commerce", "Gare"],
    villages: ["Guitry", "Lakota", "Hiré"],
  },
  {
    nom: "Lakota",
    region: "Lôh-Djiboua",
    quartiers: ["Centre"],
    villages: ["Goudouko", "Nioukouri"],
  },

  // ——— Sud-Ouest ———
  {
    nom: "San-Pédro",
    region: "San-Pédro",
    quartiers: [
      "Centre", "Bardot", "Séwéké", "Bardo", "Zone Portuaire", "Balmer",
      "Cité", "Quartier Martin",
    ],
    villages: ["Grand-Béréby", "Tabou", "Doba", "Gabiadji"],
  },
  {
    nom: "Tabou",
    region: "San-Pédro",
    quartiers: ["Centre"],
    villages: ["Grabo", "Djouroutou", "Olodio"],
  },
  {
    nom: "Soubré",
    region: "Nawa",
    quartiers: ["Centre", "Commerce"],
    villages: ["Buyo", "Méagui", "Grand-Zattry"],
  },
  {
    nom: "Sassandra",
    region: "Gbôklé",
    quartiers: ["Centre", "Port"],
    villages: ["Fresco", "Dakpadou", "Grihiri"],
  },

  // ——— Est ———
  {
    nom: "Abengourou",
    region: "Indénié-Djuablin",
    quartiers: ["Centre", "Residence", "Commerce", "Habitat"],
    villages: ["Agnibilékrou", "Bettié", "Niablé", "Zaranou"],
  },
  {
    nom: "Agnibilékrou",
    region: "Indénié-Djuablin",
    quartiers: ["Centre"],
    villages: ["Damé", "Tanguelan"],
  },
  {
    nom: "Bondoukou",
    region: "Gontougo",
    quartiers: ["Centre", "Commerce"],
    villages: ["Tanda", "Koun-Fao", "Transua"],
  },
  {
    nom: "Tanda",
    region: "Gontougo",
    quartiers: ["Centre"],
    villages: ["Koun-Fao", "Transua"],
  },
];

export function getVille(nom: string): VilleCI | undefined {
  const n = nom.toLowerCase().trim();
  return VILLES_CI.find((v) => v.nom.toLowerCase() === n);
}

export function listVillesNoms(): string[] {
  return VILLES_CI.map((v) => v.nom).sort((a, b) => a.localeCompare(b, "fr"));
}

export function listAllQuartiers(): string[] {
  const set = new Set<string>();
  for (const v of VILLES_CI) {
    for (const q of v.quartiers) set.add(q);
  }
  return Array.from(set).sort((a, b) => a.localeCompare(b, "fr"));
}

export function listAllVillages(): string[] {
  const set = new Set<string>();
  for (const v of VILLES_CI) {
    for (const g of v.villages || []) set.add(g);
  }
  return Array.from(set).sort((a, b) => a.localeCompare(b, "fr"));
}

export function searchLocalites(query: string, limit = 30): { type: "ville" | "quartier" | "village"; nom: string; ville?: string }[] {
  const q = query.toLowerCase().trim();
  if (!q) return [];
  const out: { type: "ville" | "quartier" | "village"; nom: string; ville?: string }[] = [];
  for (const v of VILLES_CI) {
    if (v.nom.toLowerCase().includes(q)) out.push({ type: "ville", nom: v.nom });
    for (const quartier of v.quartiers) {
      if (quartier.toLowerCase().includes(q)) out.push({ type: "quartier", nom: quartier, ville: v.nom });
    }
    for (const village of v.villages || []) {
      if (village.toLowerCase().includes(q)) out.push({ type: "village", nom: village, ville: v.nom });
    }
    if (out.length >= limit) break;
  }
  return out.slice(0, limit);
}

export function matchLocalisation(
  text: string | null | undefined,
  opts: { ville?: string; quartier?: string; village?: string; pays?: string }
): boolean {
  const hay = (text || "").toLowerCase();
  if (opts.ville) {
    const v = opts.ville.toLowerCase();
    if (v.includes("toute") || v.includes("côte") || v.includes("cote")) {
      /* ok */
    } else if (!hay.includes(v)) {
      return false;
    }
  }
  if (opts.quartier && !hay.includes(opts.quartier.toLowerCase())) return false;
  if (opts.village && !hay.includes(opts.village.toLowerCase())) return false;
  if (opts.pays && opts.pays !== PAYS_DEFAUT) {
    if (
      !hay.includes(opts.pays.toLowerCase()) &&
      !hay.includes("côte d'ivoire") &&
      !hay.includes("cote d'ivoire")
    ) {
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
  const bits = [parts.quartier, parts.village, parts.ville, parts.pays || PAYS_DEFAUT].filter(Boolean);
  if (bits.length) return bits.join(" · ");
  return parts.adresse || "";
}
