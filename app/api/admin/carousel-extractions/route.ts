import { z } from "zod";
import { db } from "@/lib/db";
import { hasCapability } from "@/lib/permissions";
import { assertExtractionSaintVisible, extractionHttp, extractionJson } from "@/lib/carousel-extraction-http";
import { carouselSourceSelect, sourceEnvelope, saveCarouselExtraction, CarouselExtractionError } from "@/lib/carousel-extractions";
import { extractionInputSchema } from "@/lib/carousel-extraction-domain";

export const runtime = "nodejs";

export async function GET(request: Request) {
  return extractionHttp(request, null, async actor => {
    const query = new URL(request.url).searchParams;
    const instagramItemId = query.get("instagramItemId");
    const saintId = query.get("saintId");
    const saintScope = hasCapability(actor.roles, "view_full_saint_catalog") ? {} : { teamVisibility: "public" as const };
    if (instagramItemId) {
      if (!saintId) throw new CarouselExtractionError(400, "Provide the matched saintId.");
      await assertExtractionSaintVisible(actor, saintId);
      const source = await db.instagramItem.findFirst({
        where: { id: instagramItemId, saints: { some: { saintId, matchStatus: { in: ["matched", "published"] } } } },
        select: carouselSourceSelect
      });
      if (!source) throw new CarouselExtractionError(404, "Matched carousel not found.");
      const saint = await db.saint.findUnique({ where: { id: saintId }, select: {
        id: true, displayName: true, canonicalName: true, birthDateRaw: true, samadhiDateRaw: true,
        version: true, places: { include: { place: true } }, traditions: { include: { tradition: { select: { id: true, name: true } } } }
      } });
      return { ...sourceEnvelope(source), saint };
    }
    const cursor = query.get("cursor");
    if (query.get("view") === "extractions") {
      const rows = await db.carouselExtraction.findMany({
        where: { ...(saintId ? { saintId } : {}), saint: saintScope },
        orderBy: { id: "asc" }, take: 51, ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
        select: { id: true, instagramItemId: true, saintId: true, createdAt: true, extractor: true, sourceFingerprint: true }
      });
      return { extractions: rows.slice(0, 50), nextCursor: rows.length > 50 ? rows[49].id : null };
    }
    const before = z.string().datetime({ offset: true }).parse(query.get("before"));
    const rows = await db.instagramItem.findMany({
      where: { type: "carousel", status: { not: "ignored" }, OR: [{ contentType: "biography" }, { contentType: null }],
        postedAt: { lt: new Date(before) },
        saints: { some: { ...(saintId ? { saintId } : {}), matchStatus: { in: ["matched", "published"] }, saint: saintScope } } },
      orderBy: { id: "asc" }, take: 51, ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
      select: { id: true, instagramUrl: true, postedAt: true, contentType: true,
        saints: { where: { matchStatus: { in: ["matched", "published"] }, saint: saintScope },
          select: { saintId: true, isPrimary: true } },
        _count: { select: { mediaAssets: true, carouselExtractions: true } } }
    });
    return { before, candidates: rows.slice(0, 50), nextCursor: rows.length > 50 ? rows[49].id : null };
  });
}

export async function POST(request: Request) {
  return extractionHttp(request, "edit_long_form_content", async actor => {
    const input = extractionInputSchema.parse(await extractionJson(request));
    await assertExtractionSaintVisible(actor, input.saintId);
    return { extraction: await saveCarouselExtraction(input, actor.id) };
  });
}
