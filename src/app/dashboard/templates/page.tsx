
"use client";

import { useMemo, useState } from "react";
import { MessageCircle } from "lucide-react";

const TEMPLATES = [
  {
    id: "visite",
    title: "Confirmation de visite",
    body: "Bonjour {nom}, votre visite pour le bien « {bien} » est confirmée le {date}. Merci — KTP Immobilier.",
  },
  {
    id: "dispo",
    title: "Bien disponible",
    body: "Bonjour {nom}, le bien « {bien} » à {adresse} est toujours disponible. Souhaitez-vous planifier une visite ? — KTP Immobilier",
  },
  {
    id: "rappel",
    title: "Rappel propriétaire",
    body: "Bonjour {nom}, rappel concernant votre bien « {bien} ». Merci de nous confirmer la disponibilité. — KTP Immobilier",
  },
];

export default function TemplatesPage() {
  const [phone, setPhone] = useState("225");
  const [nom, setNom] = useState("");
  const [bien, setBien] = useState("");
  const [adresse, setAdresse] = useState("");
  const [date, setDate] = useState("");
  const [active, setActive] = useState(TEMPLATES[0].id);

  const text = useMemo(() => {
    const t = TEMPLATES.find((x) => x.id === active) || TEMPLATES[0];
    return t.body
      .replace("{nom}", nom || "Client")
      .replace("{bien}", bien || "le logement")
      .replace("{adresse}", adresse || "—")
      .replace("{date}", date || "à convenir");
  }, [active, nom, bien, adresse, date]);

  const wa = `https://wa.me/${phone.replace(/\D/g, "")}?text=${encodeURIComponent(text)}`;

  return (
    <div className="max-w-2xl">
      <h1 className="text-2xl font-bold mb-1 flex items-center gap-2">
        <MessageCircle className="w-6 h-6 text-emerald-600" /> Templates WhatsApp
      </h1>
      <p className="text-slate-500 text-sm mb-6">Préparez un message et ouvrez WhatsApp en un clic</p>
      <div className="rounded-2xl border bg-white p-5 space-y-3">
        <div className="flex flex-wrap gap-2">
          {TEMPLATES.map((t) => (
            <button key={t.id} type="button" onClick={() => setActive(t.id)}
              className={`text-xs px-3 py-1.5 rounded-full border ${active === t.id ? "bg-emerald-600 text-white border-emerald-600" : "bg-white"}`}>
              {t.title}
            </button>
          ))}
        </div>
        <input className="w-full border rounded-xl px-3 py-2" placeholder="N° WhatsApp (ex: 22507...)" value={phone} onChange={(e) => setPhone(e.target.value)} />
        <input className="w-full border rounded-xl px-3 py-2" placeholder="Nom du contact" value={nom} onChange={(e) => setNom(e.target.value)} />
        <input className="w-full border rounded-xl px-3 py-2" placeholder="Nom du bien" value={bien} onChange={(e) => setBien(e.target.value)} />
        <input className="w-full border rounded-xl px-3 py-2" placeholder="Adresse" value={adresse} onChange={(e) => setAdresse(e.target.value)} />
        <input className="w-full border rounded-xl px-3 py-2" placeholder="Date de visite" value={date} onChange={(e) => setDate(e.target.value)} />
        <div className="rounded-xl bg-slate-50 p-3 text-sm whitespace-pre-wrap">{text}</div>
        <a href={wa} target="_blank" rel="noreferrer" className="inline-flex rounded-xl bg-emerald-600 text-white px-4 py-2.5 text-sm font-medium">
          Ouvrir WhatsApp
        </a>
      </div>
    </div>
  );
}
