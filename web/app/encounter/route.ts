import { connection } from "next/server";
import { getSaints } from "@/lib/library";

/** Leads to a saint nobody chose. The sun on Home and Saints does the same in front of one's eyes. */
export async function GET(request: Request) {
  await connection();
  const saints = await getSaints();
  const { href } = saints[Math.floor(Math.random() * saints.length)];
  return new Response(null, { status: 307, headers: { Location: new URL(href!, request.url).pathname, "Cache-Control": "no-store" } });
}
