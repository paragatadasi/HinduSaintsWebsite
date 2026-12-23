import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readFile, readdir } from "node:fs/promises";
import pg from "pg";
import { carouselExtractionSchema, extractionFingerprint } from "../lib/carousel-extraction-domain";

// Explicit disposable target only. Run with tsx and DATABASE_URL already configured.
const target = new URL(process.env.DATABASE_URL ?? "http://invalid");
if (!["localhost", "127.0.0.1", "[::1]"].includes(target.hostname) ||
    !target.pathname.startsWith("/carousel_extraction_test_")) {
  throw new Error("Use a fresh disposable localhost carousel_extraction_test_ database.");
}
const sql = new pg.Client({ connectionString: target.href });
await sql.connect();
assert.equal((await sql.query("SELECT COUNT(*)::int AS count FROM information_schema.tables WHERE table_schema='public'")).rows[0].count, 0);
for (const name of (await readdir("prisma/migrations")).filter(name => /^\d/.test(name)).sort()) {
  await sql.query(await readFile(`prisma/migrations/${name}/migration.sql`, "utf8"));
}
await sql.end();
const { db } = await import("../lib/db");
const { sourceEnvelope, carouselSourceSelect, saveCarouselExtraction, reviewCarouselExtraction, readCarouselExtraction } = await import("../lib/carousel-extractions");

const evidence = { slideNumbers: [2], sourceText: "A traveller visited.", confidence: "high" as const };
const metadata = { rawText: "as printed", proposedValue: null, confidence: "medium" as const };
const reviewer = { kind: "agent" as const, name: "independent-review-agent", version: "fixture-1", instructionsVersion: "1" };
try {
  const actor = await db.user.create({ data: { email: "extractor@example.invalid", roles: ["editor"] } });
  const saint = await db.saint.create({ data: { canonicalName: "Fixture Saint", displayName: "Fixture Saint", slug: "carousel-fixture", birthDateRaw: "preserved" } });
  const createItem = () => db.instagramItem.create({ data: {
    instagramUrl: "https://www.instagram.com/p/" + randomUUID() + "/", type: "carousel", contentType: "biography",
    postedAt: new Date("2025-07-28T12:00:00Z"),
    saints: { create: { saintId: saint.id, matchStatus: "matched" } },
    mediaAssets: { create: [0, 1].map(sortOrder => ({
      sortOrder, isCover: sortOrder === 0, sourceUrl: "https://example.invalid/slide-" + sortOrder,
      cachedUrl: "/uploads/fixture-" + sortOrder + ".jpg"
    })) }
  }, select: carouselSourceSelect });
  const item = await createItem();
  const documentFor = (item: Awaited<ReturnType<typeof createItem>>) => carouselExtractionSchema.parse({
    schemaVersion: 1, language: "English",
    slides: item.mediaAssets.map((media, index) => ({
      number: index + 1, sourceMediaAssetId: media.id, rawText: index ? "A traveller visited." : "Fixture title"
    })),
    titleSlide: { saintName: metadata, dates: metadata, location: metadata, traditions: metadata },
    sections: [{ id: "visit", title: "The visitor", bodyMarkdown: "A traveller visited.", evidence }],
    images: [{ id: "portrait", sourceMediaAssetId: item.mediaAssets[1].id, slideNumber: 2, sectionId: "visit",
      caption: "The visitor", altText: null, evidence }],
    stories: [{ id: "visitor", title: "The visitor", kind: "anecdote", sectionIds: ["visit"], imageIds: ["portrait"],
      bodyMarkdown: "A traveller visited.", standaloneReason: "A complete encounter.", contextNeeded: null, evidence }],
    warnings: []
  });
  const inputFor = (item: Awaited<ReturnType<typeof createItem>>) => ({
    clientRequestId: randomUUID(), instagramItemId: item.id, saintId: saint.id,
    sourceFingerprint: sourceEnvelope(item).sourceFingerprint,
    extractor: { name: "extraction-agent", version: "fixture-1", promptVersion: "1" },
    rawOutput: { transcript: "Original agent output" }, document: documentFor(item)
  });
  const input = inputFor(item);
  const extraction = await saveCarouselExtraction(input, actor.id);
  assert.equal((await saveCarouselExtraction(input, actor.id)).id, extraction.id);
  await assert.rejects(saveCarouselExtraction({ ...input, rawOutput: "changed retry" }, actor.id), /different extraction/);
  const other = await createItem();
  await saveCarouselExtraction(inputFor(other), actor.id);
  assert.equal(await db.carouselExtraction.count({ where: { saintId: saint.id } }), 2);

  const review = { clientRequestId: randomUUID(), componentKey: "metadata:location", expectedVersion: 0,
    decision: "approved", reviewer, editedValue: { ...metadata, proposedValue: "Reviewed place" } };
  const races = await Promise.allSettled([
    reviewCarouselExtraction(extraction.id, review, actor.id),
    reviewCarouselExtraction(extraction.id, { ...review, clientRequestId: randomUUID() }, actor.id)
  ]);
  assert.equal(races.filter(result => result.status === "fulfilled").length, 1);
  const winner = races.find(result => result.status === "fulfilled");
  assert.ok(winner?.status === "fulfilled");
  const winnerInput = { ...review, clientRequestId: winner.value.clientRequestId };
  assert.equal((await reviewCarouselExtraction(extraction.id, winnerInput, actor.id)).id, winner.value.id);
  const storyReview = { clientRequestId: randomUUID(), componentKey: "story:visitor", expectedVersion: 0,
    decision: "rejected", reviewer, note: "Requires more context." };
  await reviewCarouselExtraction(extraction.id, storyReview, actor.id);
  const readback = await readCarouselExtraction(extraction.id);
  assert.equal(readback.stale, false);
  assert.equal(readback.components.find(component => component.key === "metadata:location")?.decision, "approved");
  assert.equal(readback.components.find(component => component.key === "story:visitor")?.decision, "rejected");
  assert.equal(readback.components.find(component => component.key === "section:visit")?.decision, "pending");
  assert.equal((await db.saint.findUniqueOrThrow({ where: { id: saint.id } })).birthDateRaw, "preserved");
  assert.equal(await db.biography.count(), 0);
  assert.equal(await db.saintPlace.count(), 0);

  await db.instagramItem.update({ where: { id: item.id }, data: { captionText: "New source evidence" } });
  assert.equal((await readCarouselExtraction(extraction.id)).stale, true);
  await assert.rejects(reviewCarouselExtraction(extraction.id, {
    ...review, clientRequestId: randomUUID(), expectedVersion: 1
  }, actor.id), /Source evidence changed/);
  assert.equal(extractionFingerprint((await db.carouselExtraction.findUniqueOrThrow({ where: { id: extraction.id } })).document),
    extractionFingerprint(input.document));
  console.log("Carousel extraction database verification passed.");
} finally {
  await db.$disconnect();
}
