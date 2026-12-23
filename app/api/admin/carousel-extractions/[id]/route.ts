import { assertExtractionSaintVisible, extractionHttp } from "@/lib/carousel-extraction-http";
import { db } from "@/lib/db";
import { CarouselExtractionError, readCarouselExtraction } from "@/lib/carousel-extractions";

export const runtime = "nodejs";
export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  return extractionHttp(request, null, async actor => {
    const { id } = await context.params;
    const row = await db.carouselExtraction.findUnique({ where: { id }, select: { saintId: true } });
    if (!row) throw new CarouselExtractionError(404, "Extraction not found.");
    await assertExtractionSaintVisible(actor, row.saintId);
    return readCarouselExtraction(id);
  });
}
