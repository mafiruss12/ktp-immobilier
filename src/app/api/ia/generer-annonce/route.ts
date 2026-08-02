import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";

export async function POST(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Non autorisé" }, { status: 401 });

  const body = await request.json();
  const { type, sous_type, transaction, prix, adresse, caracteristiques, bien_id } = body;

  const typeLabel = type === "TERRAIN" ? "Terrain" : "Maison";
  const transLabel = transaction === "VENTE" ? "à vendre" : "à louer";
  const prixFmt = new Intl.NumberFormat("fr-CI").format(Number(prix) || 0);

  const titre = `${typeLabel}${sous_type ? ` ${String(sous_type).replace(/_/g, " ")}` : ""} ${transLabel} — ${adresse || "Anyama-Ebimpé"}`;

  const description = [
    `Découvrez ce ${typeLabel.toLowerCase()}${sous_type ? ` (${String(sous_type).replace(/_/g, " ")})` : ""} ${transLabel} situé à ${adresse || "Anyama-Ebimpé"}.`,
    caracteristiques ? `\n\nCaractéristiques : ${caracteristiques}` : "",
    `\n\nPrix : ${prixFmt} FCFA`,
    `\n\nBien vérifié par KTP Immobilier. Contactez-nous pour organiser une visite.`,
    `\n\n📍 Zone : Anyama-Ebimpé, Côte d'Ivoire`,
    `\n🔑 KTP Immobilier — Trouver. Visiter. S'installer.`,
  ].join("");

  const points_forts = [
    "Bien vérifié par un agent terrain",
    adresse ? `Localisation : ${adresse}` : "Zone Anyama-Ebimpé",
    transaction === "LOCATION" ? "Disponible à la location" : "Opportunité d'achat",
    "Accompagnement jusqu'à l'installation",
  ];

  const facebook_post = `🏠 ${titre}\n\n💰 ${prixFmt} FCFA\n\n${description.slice(0, 200)}...\n\n👉 Demandez une visite sur KTP Immobilier\n#Immobilier #CôteDIvoire #Anyama #KTP`;

  const whatsapp_post = `*${titre}*\n\nPrix : *${prixFmt} FCFA*\n\n${caracteristiques || "Bien disponible immédiatement."}\n\nIntéressé(e) ? Répondez à ce message ou demandez une visite sur la plateforme KTP Immobilier.`;

  if (bien_id) {
    await supabase.from("generations_ia").insert({
      bien_id,
      prompt: body,
      titre_genere: titre,
      description_generee: description,
      points_forts,
      facebook_post,
      whatsapp_post,
      created_by: user.id,
      validated: false,
    });
  }

  return NextResponse.json({ titre, description, points_forts, facebook_post, whatsapp_post });
}
