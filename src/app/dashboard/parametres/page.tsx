import { cookies } from "next/headers";
import { FB_EMAIL_COOKIE, FB_UID_COOKIE } from "@/lib/firebase/session";
import { ensureProfile } from "@/lib/firebase/db";
import { ParametresForm } from "@/components/dashboard/parametres-form";

export const dynamic = "force-dynamic";

export default async function ParametresPage() {
  const jar = await cookies();
  const uid = jar.get(FB_UID_COOKIE)?.value || "";
  const email = (jar.get(FB_EMAIL_COOKIE)?.value || "").toLowerCase();
  const profile = uid && email ? await ensureProfile(uid, email) : null;

  return (
    <div className="max-w-xl">
      <h1 className="text-2xl font-bold text-slate-900 mb-1">Paramètres</h1>
      <p className="text-slate-500 text-sm mb-6">Profil, avatar, sécurité</p>
      <ParametresForm
        email={email}
        initial={{
          full_name: String(profile?.full_name || ""),
          phone: String(profile?.phone || ""),
          role: String(profile?.role || ""),
          agent_code: String(profile?.agent_code || ""),
          avatar_url: profile?.avatar_url ? String(profile.avatar_url) : "",
          two_factor_enabled: Boolean(profile?.two_factor_enabled),
        }}
      />
    </div>
  );
}
