import { NextResponse } from "next/server";
import { matchesEtag } from "@/lib/http-etag";
import { isKiosk } from "@/lib/kiosk-key";
import { getKioskMuseum } from "@/lib/kiosk-museum-data";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Which saints stand in which vitrine, for the entrance screen alone. It sends KIOSK_MUSEUM_KEY.
 * Everybody else gets the same answer as for an address that does not exist.
 */
export async function GET(request: Request) {
  if (!isKiosk(request.headers.get("authorization"), process.env.KIOSK_MUSEUM_KEY)) return new NextResponse(null, { status: 404 });
  const museum = await getKioskMuseum();
  const etag = `"${museum.version}"`;
  const headers = { "Cache-Control": "private, no-store", ETag: etag };
  if (matchesEtag(request.headers.get("if-none-match"), etag)) return new NextResponse(null, { status: 304, headers });
  return NextResponse.json(museum, { headers });
}
