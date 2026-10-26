import { NextResponse } from "next/server";

/** ads.txt AdSense — doit rester accessible sans auth, en text/plain */
const ADS_TXT = "google.com, pub-8982638228327611, DIRECT, f08c47fec0942fa0\n";

export function GET() {
  return new NextResponse(ADS_TXT, {
    status: 200,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=0, must-revalidate",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
