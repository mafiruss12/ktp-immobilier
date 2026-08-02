"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";

export default function ParametresPage() {
  const [profile, setProfile] = useState<{ full_name: string; email: string; phone: string | null; role: string; agent_code: string | null } | null>(null);

  useEffect(() => {
    const supabase = createClient();
    supabase.auth.getUser().then(async ({ data: { user } }) => {
      if (!user) return;
      const { data } = await supabase.from("profiles").select("*").eq("id", user.id).single();
      setProfile(data);
    });
  }, []);

  if (!profile) return <div className="text-slate-500">Chargement...</div>;

  return (
    <div className="max-w-lg">
      <h1 className="text-2xl font-bold text-slate-900 mb-6">Paramètres</h1>
      <div className="bg-white rounded-2xl border p-6 space-y-4">
        <div>
          <p className="text-xs text-slate-500 uppercase tracking-wide">Nom</p>
          <p className="font-medium">{profile.full_name}</p>
        </div>
        <div>
          <p className="text-xs text-slate-500 uppercase tracking-wide">Email</p>
          <p className="font-medium">{profile.email}</p>
        </div>
        <div>
          <p className="text-xs text-slate-500 uppercase tracking-wide">Rôle</p>
          <p className="font-medium">{profile.role}</p>
        </div>
        {profile.agent_code && (
          <div>
            <p className="text-xs text-slate-500 uppercase tracking-wide">Code</p>
            <p className="font-medium">{profile.agent_code}</p>
          </div>
        )}
      </div>
    </div>
  );
}
