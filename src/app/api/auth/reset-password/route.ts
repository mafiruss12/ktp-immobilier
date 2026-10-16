import { NextRequest, NextResponse } from "next/server";
import { firebaseSendPasswordReset } from "@/lib/firebase/auth-rest";
import { isFirebaseAuthEnabled } from "@/lib/firebase/config";
import { rateLimit } from "@/lib/security/rate-limit";

export async function POST(req: NextRequest) {
  if (!isFirebaseAuthEnabled()) {
    return NextResponse.json({ error: "Firebase non configuré." }, { status: 503 });
  }
  const body = await req.json().catch(() => ({}));
  const email = String(body.email || "").trim().toLowerCase();
  if (!email || !email.includes("@")) {
    return NextResponse.json({ error: "E-mail invalide." }, { status: 400 });
  }
  if (!rateLimit(`reset:${email}`, 3, 600_000)) {
    return NextResponse.json(
      { error: "Trop de demandes. Réessayez dans quelques minutes." },
      { status: 429 }
    );
  }
  const result = await firebaseSendPasswordReset(email);
  if (!result.ok) {
    return NextResponse.json({ error: result.error || "Envoi impossible." }, { status: 400 });
  }
  return NextResponse.json({
    ok: true,
    message:
      "Si un compte existe avec cet e-mail, un lien de réinitialisation vient d'être envoyé. Vérifiez votre boîte de réception (et les spams).",
  });
}
