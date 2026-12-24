import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { requireCapability, assertSaintsVisibleToUser } from "@/lib/admin-access";
import { readCarouselExtraction } from "@/lib/carousel-extractions";
import { ReviewSection, ReviewWorkflow } from "@/components/admin/review-ui";

export default async function SavedCarouselExtractionPage({ params }: { params: Promise<{ id: string }> }) {
  const actor = await requireCapability("view_instagram_review");
  const { id } = await params;
  const row = await db.carouselExtraction.findUnique({ where: { id }, select: { saintId: true } });
  if (!row) notFound();
  await assertSaintsVisibleToUser(actor, [row.saintId]);
  const extraction = await readCarouselExtraction(id);
  return <div className="admin-stack">
    <h1>Saved carousel extraction</h1>
    <ReviewWorkflow eyebrow="Archive record" title={extraction.id}>
      <ReviewSection title="Saved source">
        <p>Saint ID {extraction.saintId}</p>
        <p>Carousel ID {extraction.instagramItemId}</p>
        <p>{extraction.stale ? "Source changed since this extraction." : "Source matches the saved snapshot."}</p>
        <a href={"/api/admin/carousel-extractions/" + extraction.id}>Open full saved JSON</a>
      </ReviewSection>
      <ReviewSection title="Original extraction output">
        <label className="admin-field">Saved raw output<textarea readOnly rows={24} value={JSON.stringify(extraction.rawOutput, null, 2)} /></label>
      </ReviewSection>
      <ReviewSection title="Structured document">
        <label className="admin-field">Saved document<textarea readOnly rows={18} value={JSON.stringify(extraction.document, null, 2)} /></label>
      </ReviewSection>
    </ReviewWorkflow>
  </div>;
}
