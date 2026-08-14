"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";

type Mission = {
  id: string;
  titre: string;
  status: string;
  projet_id: string | null;
  rapport: string | null;
};

export default function MissionsPage() {
  const [missions, setMissions] = useState<Mission[]>([]);
  const [titre, setTitre] = useState("");
  const [projetId, setProjetId] = useState("");
  const [error, setError] = useState("");

  async function load() {
    const supabase = createClient();
    const { data } = await supabase
      .from("missions_verification")
      .select("id, titre, status, projet_id, rapport")
      .order("created_at", { ascending: false });
    setMissions((data as Mission[]) || []);
  }

  useEffect(() => {
    load();
  }, []);

  async function create(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();
    const { error: err } = await supabase.from("missions_verification").insert({
      titre: titre.trim(),
      projet_id: projetId.trim() || null,
      status: "ASSIGNED",
      created_by: user?.id,
      assignee_id: user?.id,
    });
    if (err) {
      setError(err.message);
      return;
    }
    setTitre("");
    setProjetId("");
    await load();
  }

  return (
    <div className="max-w-2xl space-y-6">
      <h1 className="text-xl font-bold">Missions vérification terrain</h1>
      <p className="text-xs text-slate-500">
        Préparation du rôle vérificateur. Validation finale réservée à l&apos;admin. Pas de déblocage
        de fonds automatisé.
      </p>
      <form onSubmit={create} className="bg-white border rounded-2xl p-4 space-y-2">
        <input
          required
          value={titre}
          onChange={(e) => setTitre(e.target.value)}
          placeholder="Titre mission"
          className="w-full border rounded-xl px-3 py-2 text-sm"
        />
        <input
          value={projetId}
          onChange={(e) => setProjetId(e.target.value)}
          placeholder="ID projet (optionnel)"
          className="w-full border rounded-xl px-3 py-2 text-sm"
        />
        <button type="submit" className="px-3 py-2 rounded-xl bg-blue-600 text-white text-sm">
          Créer
        </button>
        {error && <p className="text-xs text-red-600">{error}</p>}
      </form>
      <div className="bg-white border rounded-2xl divide-y">
        {missions.map((m) => (
          <div key={m.id} className="p-3 text-sm">
            <p className="font-medium">{m.titre}</p>
            <p className="text-xs text-slate-500">{m.status}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
