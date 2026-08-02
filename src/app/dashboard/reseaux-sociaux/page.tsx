"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import {
  Share2, Facebook, Instagram, MessageCircle, ExternalLink,
  CheckCircle2, Circle, Copy, Check, AlertTriangle, Link2
} from "lucide-react";

type TokenStatus = {
  facebook_page: boolean;
  facebook_token: boolean;
  instagram: boolean;
  whatsapp: boolean;
};

export default function ReseauxSociauxPage() {
  const [role, setRole] = useState("");
  const [copied, setCopied] = useState("");
  const [links, setLinks] = useState({
    facebook: "",
    instagram: "",
    whatsapp: "",
    tiktok: "",
  });

  useEffect(() => {
    const supabase = createClient();
    supabase.auth.getUser().then(async ({ data: { user } }) => {
      if (!user) return;
      const { data } = await supabase.from("profiles").select("role").eq("id", user.id).single();
      setRole(data?.role || "");
    });
    try {
      const raw = localStorage.getItem("ktp_social_links");
      if (raw) setLinks(JSON.parse(raw));
    } catch {}
  }, []);

  function saveLinks() {
    localStorage.setItem("ktp_social_links", JSON.stringify(links));
    setCopied("saved");
    setTimeout(() => setCopied(""), 2000);
  }

  function copyText(id: string, text: string) {
    navigator.clipboard.writeText(text);
    setCopied(id);
    setTimeout(() => setCopied(""), 2000);
  }

  if (role && role !== "SUPER_ADMIN") {
    return (
      <div className="bg-white rounded-2xl border p-8 text-center text-slate-500">
        Section réservée au Super Admin.
      </div>
    );
  }

  const steps = [
    {
      id: "fb-page",
      title: "1. Page Facebook KTP Immobilier",
      items: [
        "Va sur facebook.com → Créer une Page",
        "Nom : KTP Immobilier",
        "Catégorie : Agence immobilière / Immobilier",
        "Ajoute logo + bannière (ceux générés)",
        "Note l’URL de la page (ex. facebook.com/ktpimmobilier)",
      ],
      link: "https://www.facebook.com/pages/create",
      linkLabel: "Créer la page Facebook",
    },
    {
      id: "meta-dev",
      title: "2. Compte Meta for Developers",
      items: [
        "Va sur developers.facebook.com",
        "Connecte-toi avec le même compte Facebook",
        "Mes applications → Créer une application",
        "Type : Business",
        "Nom : KTP Immobilier",
      ],
      link: "https://developers.facebook.com/apps/creation/",
      linkLabel: "Créer l’app Meta",
    },
    {
      id: "fb-token",
      title: "3. Token Page Facebook (Graph API)",
      items: [
        "Dans ton app Meta → Ajouter le produit « Facebook Login » (optionnel) + « Pages »",
        "Outils → Graph API Explorer",
        "Sélectionne ton app + ta Page KTP Immobilier",
        "Permissions : pages_show_list, pages_read_engagement, pages_manage_posts, pages_manage_metadata",
        "Générer un token utilisateur → puis échanger contre un Page Access Token long-lived",
        "Copie le token (commence souvent par EAAG…)",
      ],
      link: "https://developers.facebook.com/tools/explorer/",
      linkLabel: "Graph API Explorer",
    },
    {
      id: "ig",
      title: "4. Instagram (optionnel)",
      items: [
        "Crée un compte Instagram Business @ktpimmobilier",
        "Lie-le à ta Page Facebook (Réglages Page → Instagram)",
        "Dans Meta Developers, ajoute Instagram Graph API si besoin",
      ],
      link: "https://www.instagram.com/accounts/emailsignup/",
      linkLabel: "Créer Instagram",
    },
    {
      id: "wa",
      title: "5. WhatsApp Business",
      items: [
        "WhatsApp Business sur téléphone (gratuit) pour démarrer",
        "Ou WhatsApp Cloud API (Meta) pour automatisation avancée",
        "Pour Cloud API : Meta Developers → Ajouter WhatsApp → numéro de test",
        "Token : le même écosystème Meta peut fournir un token WhatsApp",
      ],
      link: "https://business.whatsapp.com/",
      linkLabel: "WhatsApp Business",
    },
  ];

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
          <Share2 className="w-6 h-6 text-blue-600" /> Réseaux sociaux
        </h1>
        <p className="text-slate-500 text-sm mt-1">
          Guide pour créer les pages et récupérer les tokens — envoie-les ensuite pour configuration
        </p>
      </div>

      <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 flex gap-3 text-sm text-amber-900">
        <AlertTriangle className="w-5 h-5 shrink-0 text-amber-600" />
        <div>
          <p className="font-medium">Ne colle jamais tes tokens dans un chat public.</p>
          <p className="mt-1 text-amber-800">
            Envoie-les ici en message privé (ou dans ce chat sécurisé). Format attendu ci-dessous.
          </p>
        </div>
      </div>

      {/* Liens publics */}
      <div className="bg-white rounded-2xl border p-5 space-y-4">
        <h2 className="font-semibold flex items-center gap-2">
          <Link2 className="w-4 h-4" /> Liens publics (une fois créés)
        </h2>
        <div className="grid gap-3">
          {[
            { key: "facebook", label: "Facebook", placeholder: "https://facebook.com/ton-page" },
            { key: "instagram", label: "Instagram", placeholder: "https://instagram.com/ktpimmobilier" },
            { key: "whatsapp", label: "WhatsApp (lien wa.me)", placeholder: "https://wa.me/22507XXXXXXXX" },
            { key: "tiktok", label: "TikTok (optionnel)", placeholder: "https://tiktok.com/@ktpimmobilier" },
          ].map((f) => (
            <div key={f.key}>
              <label className="text-xs text-slate-500 uppercase">{f.label}</label>
              <input
                value={links[f.key as keyof typeof links]}
                onChange={(e) => setLinks({ ...links, [f.key]: e.target.value })}
                placeholder={f.placeholder}
                className="mt-0.5 w-full px-3 py-2 rounded-xl border text-sm outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          ))}
        </div>
        <button type="button" onClick={saveLinks}
          className="px-4 py-2 rounded-xl bg-blue-600 text-white text-sm font-medium hover:bg-blue-700">
          {copied === "saved" ? "Enregistré ✓" : "Enregistrer les liens"}
        </button>
      </div>

      {/* Guide étapes */}
      <div className="space-y-4">
        {steps.map((s) => (
          <div key={s.id} className="bg-white rounded-2xl border p-5">
            <h3 className="font-semibold text-slate-900 mb-3">{s.title}</h3>
            <ol className="list-decimal list-inside space-y-1.5 text-sm text-slate-600 mb-4">
              {s.items.map((item, i) => (
                <li key={i}>{item}</li>
              ))}
            </ol>
            <a
              href={s.link}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-blue-600 hover:underline"
            >
              {s.linkLabel} <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        ))}
      </div>

      {/* Format à envoyer */}
      <div className="bg-slate-900 text-slate-100 rounded-2xl p-5 space-y-3">
        <h2 className="font-semibold text-white">Format à m’envoyer</h2>
        <p className="text-sm text-slate-300">
          Quand tu as tout, copie ce modèle, remplis-le et envoie-le dans le chat :
        </p>
        <pre className="text-xs bg-black/40 rounded-xl p-4 overflow-x-auto text-emerald-300 whitespace-pre-wrap">{`Facebook Page URL: 
Facebook Page ID: 
Facebook Page Access Token: 

Instagram URL: 
WhatsApp numéro (avec indicatif): 
WhatsApp Business Token (si Cloud API): 

Notes: `}</pre>
        <button
          type="button"
          onClick={() =>
            copyText(
              "template",
              `Facebook Page URL: \nFacebook Page ID: \nFacebook Page Access Token: \n\nInstagram URL: \nWhatsApp numéro (avec indicatif): \nWhatsApp Business Token (si Cloud API): \n\nNotes: `
            )
          }
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white/10 text-sm hover:bg-white/20"
        >
          {copied === "template" ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
          Copier le modèle
        </button>
      </div>

      {/* Après tokens */}
      <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-5 text-sm text-emerald-900">
        <p className="font-semibold mb-2 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" /> Une fois les tokens reçus, je configure :
        </p>
        <ul className="list-disc list-inside space-y-1 text-emerald-800">
          <li>Variables d’environnement Vercel (sécurisées)</li>
          <li>Publication d’annonces vers Facebook (option)</li>
          <li>Liens sociaux sur le site public</li>
          <li>Boutons partage / contact WhatsApp</li>
        </ul>
      </div>
    </div>
  );
}
