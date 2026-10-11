import { NextResponse } from "next/server";
import { getGoogleAccessToken } from "@/lib/firebase/firestore";
import { listCollection, seedDemoIfEmpty } from "@/lib/firebase/db";
import { isFirebaseAuthEnabled } from "@/lib/firebase/config";

export async function GET() {
  const token = await getGoogleAccessToken();
  const authConfigured = isFirebaseAuthEnabled();
  let firestoreOk = false;
  let count = 0;
  if (token) {
    try {
      await seedDemoIfEmpty();
      const biens = await listCollection("biens", 5);
      firestoreOk = true;
      count = biens.length;
    } catch (e) {
      return NextResponse.json({
        authConfigured,
        serviceAccount: Boolean(token),
        firestoreOk: false,
        error: String(e),
      });
    }
  }
  return NextResponse.json({
    authConfigured,
    serviceAccount: Boolean(token),
    firestoreOk,
    biensSample: count,
    backend: "firebase",
  });
}
