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
import { ensureProfile } from "@/lib/firebase/db";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  if (!isFirebaseAuthEnabled()) {
    redirect("/auth/login");
  }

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

  if (!uid || !email) redirect("/auth/login");

  const profile = await ensureProfile(uid, email);
  const role = String(profile?.role || (getAdminEmails().includes(email) ? "SUPER_ADMIN" : "CLIENT"));

  return (
    <DashboardShell
      user={{
        id: uid,
        email,
        full_name: String(profile?.full_name || email.split("@")[0]),
        role,
        agent_code: (profile?.agent_code as string | null) || null,
      }}
    >
      {children}
    </DashboardShell>
  );
}
