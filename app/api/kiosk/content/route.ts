import { NextResponse } from "next/server";
import { getKioskContent } from "@/lib/kiosk-data";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Published content for the entrance screen at the museum. Read-only and public, like the pages it
 * mirrors. The tablet asks every few minutes; while nothing has changed the answer is an empty 304.
 */
export async function GET(request: Request) {
  const content = await getKioskContent();
  const etag = `"${content.version}"`;
  const headers = { "Cache-Control": "public, max-age=60", ETag: etag };

  if (matches(request.headers.get("if-none-match"), etag)) {
    return new NextResponse(null, { status: 304, headers });
  }
  return NextResponse.json(content, { headers });
}

/** Proxies that compress a response mark its tag as weak, so W/ is ignored. */
function matches(header: string | null, etag: string) {
  return header?.split(",").some((candidate) => candidate.trim().replace(/^W\//, "").replace(/-gzip"$/, "\"") === etag) ?? false;
}
