"use client";

import { useState } from "react";
import { MessageCircle, Copy, Check } from "lucide-react";

const TEMPLATES = [
  {
    id: "visite_confirmee",
    title: "Visite confirmée",
    body: `Bonjour {nom},\n\nVotre visite pour le bien *{titre}* est confirmée.\n📅 Date : {date}\n📍 Adresse : {adresse}\n\nVotre agent KTP vous accueillera sur place.\n\nKTP Immobilier — Trouver. Visiter. S'installer.`,
  },
  {
    id: "visite_rappel",
    title: "Rappel de visite",
    body: `Bonjour {nom},\n\nRappel : visite demain pour *{titre}*.\n📍 {adresse}\n⏰ {heure}\n\nMerci de confirmer votre présence.\n\nKTP Immobilier`,
  },
  {
    id: "bien_loue",
    title: "Bien loué",
    body: `Bonjour {nom},\n\nFélicitations ! Le bien *{titre}* est désormais loué.\n\nMerci de votre confiance.\nKTP Immobilier — Trouver. Visiter. S'installer.`,
  },
  {
    id: "bien_vendu",
    title: "Bien vendu",
    body: `Bonjour {nom},\n\nBonne nouvelle : *{titre}* a trouvé preneur.\nTransaction finalisée avec succès.\n\nKTP Immobilier`,
  },
  {
    id: "nouvelle_annonce",
    title: "Nouvelle annonce",
    body: `🏠 *{titre}*\n💰 {prix} FCFA\n📍 {adresse}\n\nBien vérifié par KTP Immobilier.\nDemandez une visite : {lien}\n\n#Immobilier #Anyama #KTP`,
  },
  {
    id: "invest_interet",
    title: "KTP Invest — Accusé intérêt",
    body: `Bonjour {nom},\n\nNous avons bien reçu votre intérêt pour le projet *{titre}* sur KTP Invest.\nMontant indicatif noté. Un membre de l'équipe vous recontacte.\n\n⚠️ Ceci n'est pas une confirmation d'investissement ni un paiement.\n\nKTP Immobilier / KTP Invest\n{lien}`,
  },
  {
    id: "invest_kyc",
    title: "KTP Invest — Demande KYC",
    body: `Bonjour {nom},\n\nPour avancer sur KTP Invest (*{titre}*), merci de déposer votre KYC (CNI + selfie) dans votre espace :\n{lien}/dashboard/kyc\n\nKTP Invest`,
  },
  {
    id: "invest_tranche",
    title: "KTP Invest — Mise à jour tranche",
    body: `Bonjour {nom},\n\nMise à jour projet *{titre}* : une étape / tranche a progressé.\nDétails dans votre espace KTP.\n\nCapital non garanti.\nKTP Invest — {lien}`,
  },
  {
    id: "demande_docs",
    title: "Demande de documents",
    body: `Bonjour {nom},\n\nPour finaliser votre dossier concernant *{titre}*, merci de nous transmettre :\n- Pièce d'identité\n- Justificatif de revenus\n\nMerci,\nKTP Immobilier`,
  },
];

export default function TemplatesPage() {
  const [copied, setCopied] = useState("");
  const [vars, setVars] = useState({
    nom: "Client",
    titre: "Studio Ebimpé",
    adresse: "Anyama-Ebimpé",
    date: "05/08/2026",
    heure: "10h00",
    prix: "150000",
    lien: "https://ktp-immobilier.vercel.app/annonces",
  });

  function fill(body: string) {
    return body
      .replace(/\{nom\}/g, vars.nom)
      .replace(/\{titre\}/g, vars.titre)
      .replace(/\{adresse\}/g, vars.adresse)
      .replace(/\{date\}/g, vars.date)
      .replace(/\{heure\}/g, vars.heure)
      .replace(/\{prix\}/g, vars.prix)
      .replace(/\{lien\}/g, vars.lien);
  }

  function copy(id: string, text: string) {
    navigator.clipboard.writeText(text);
    setCopied(id);
    setTimeout(() => setCopied(""), 2000);
  }

  function openWhatsApp(text: string) {
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank");
  }

  return (
    <div>
      <h1 className="text-2xl font-bold text-slate-900 mb-1 flex items-center gap-2">
        <MessageCircle className="w-6 h-6 text-emerald-600" /> Templates WhatsApp
      </h1>
      <p className="text-slate-500 text-sm mb-6">Messages prêts à envoyer — personnalisez puis copiez ou ouvrez WhatsApp</p>

      <div className="bg-white rounded-2xl border p-4 mb-6 grid grid-cols-2 sm:grid-cols-4 gap-3">
        {Object.entries(vars).map(([k, v]) => (
          <div key={k}>
            <label className="text-xs text-slate-500 uppercase">{k}</label>
            <input value={v} onChange={(e) => setVars({ ...vars, [k]: e.target.value })}
              className="mt-0.5 w-full px-2 py-1.5 rounded-lg border text-sm outline-none focus:ring-2 focus:ring-blue-500" />
          </div>
        ))}
      </div>

      <div className="grid sm:grid-cols-2 gap-4">
        {TEMPLATES.map((t) => {
          const text = fill(t.body);
          return (
            <div key={t.id} className="bg-white rounded-2xl border p-5">
              <h3 className="font-semibold text-slate-900 mb-2">{t.title}</h3>
              <pre className="text-sm text-slate-600 whitespace-pre-wrap font-sans bg-slate-50 rounded-xl p-3 mb-3 max-h-40 overflow-y-auto">{text}</pre>
              <div className="flex gap-2">
                <button type="button" onClick={() => copy(t.id, text)}
                  className="flex-1 py-2 rounded-xl border text-sm font-medium flex items-center justify-center gap-1.5 hover:bg-slate-50">
                  {copied === t.id ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
                  {copied === t.id ? "Copié" : "Copier"}
                </button>
                <button type="button" onClick={() => openWhatsApp(text)}
                  className="flex-1 py-2 rounded-xl bg-emerald-600 text-white text-sm font-medium hover:bg-emerald-700 flex items-center justify-center gap-1.5">
                  <MessageCircle className="w-4 h-4" /> WhatsApp
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
