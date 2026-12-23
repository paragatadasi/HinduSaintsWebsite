import { z } from "zod";
import { db } from "@/lib/db";
import { assertExtractionSaintVisible, extractionError, extractionHttp, extractionJson } from "@/lib/carousel-extraction-http";
import { CarouselExtractionError, reviewCarouselExtraction, reviewRequestSchema } from "@/lib/carousel-extractions";

export const runtime = "nodejs";
const batch = z.object({ reviews: z.array(reviewRequestSchema).min(1).max(50) }).strict();
export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  return extractionHttp(request, "publish_content", async actor => {
    const { id } = await context.params;
    const extraction = await db.carouselExtraction.findUnique({ where: { id }, select: { saintId: true } });
    if (!extraction) throw new CarouselExtractionError(404, "Extraction not found.");
    await assertExtractionSaintVisible(actor, extraction.saintId);
    const input = batch.parse(await extractionJson(request));
    const results = [];
    for (const review of input.reviews) {
      try {
        results.push({ clientRequestId: review.clientRequestId, status: 200, review: await reviewCarouselExtraction(id, review, actor.id) });
      } catch (error) {
        results.push({ clientRequestId: review.clientRequestId, ...extractionError(error) });
      }
    }
    return { results };
  });
}
