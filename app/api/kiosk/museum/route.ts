import { NextResponse } from "next/server";
import { matchesEtag } from "@/lib/http-etag";
import { getKioskMuseum } from "@/lib/kiosk-museum-data";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Which saints stand in which vitrine. Whoever knows the address can read it, so it answers only
 * after the team has decided to make this public and set KIOSK_MUSEUM_PUBLIC.
 */
export async function GET(request: Request) {
  if (process.env.KIOSK_MUSEUM_PUBLIC !== "true") return new NextResponse(null, { status: 404 });
  const museum = await getKioskMuseum();
  const etag = `"${museum.version}"`;
  const headers = { "Cache-Control": "public, max-age=60", ETag: etag };
  if (matchesEtag(request.headers.get("if-none-match"), etag)) return new NextResponse(null, { status: 304, headers });
  return NextResponse.json(museum, { headers });
}
