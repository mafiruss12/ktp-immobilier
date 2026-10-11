import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { DashboardShell } from "@/components/dashboard/shell";
import { isFirebaseAuthEnabled } from "@/lib/firebase/config";
import { firebaseLookupIdToken } from "@/lib/firebase/auth-rest";
import {
  FB_EMAIL_COOKIE,
  FB_ID_COOKIE,
  FB_UID_COOKIE,
  getAdminEmails,
} from "@/lib/firebase/session";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  if (isFirebaseAuthEnabled()) {
    const jar = await cookies();
    const idToken = jar.get(FB_ID_COOKIE)?.value;
    let uid = jar.get(FB_UID_COOKIE)?.value || "";
    let email = (jar.get(FB_EMAIL_COOKIE)?.value || "").toLowerCase();

    if (idToken) {
      const looked = await firebaseLookupIdToken(idToken);
      if (looked.uid && looked.email) {
        uid = looked.uid;
        email = looked.email.toLowerCase();
      }
    }

    if (!uid || !email) {
      redirect("/auth/login");
    }

    const isAdmin = getAdminEmails().includes(email);
    return (
      <DashboardShell
        user={{
          id: uid,
          email,
          full_name: isAdmin ? "Admin KTP" : email.split("@")[0],
          role: isAdmin ? "SUPER_ADMIN" : "CLIENT",
          agent_code: null,
        }}
      >
        {children}
      </DashboardShell>
    );
  }

  // Fallback Supabase
  const { createClient } = await import("@/lib/supabase/server");
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/auth/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .single();

  return (
    <DashboardShell
      user={{
        id: user.id,
        email: user.email || "",
        full_name: profile?.full_name || "Utilisateur",
        role: profile?.role || "CLIENT",
        agent_code: profile?.agent_code,
      }}
    >
      {children}
    </DashboardShell>
  );
}
