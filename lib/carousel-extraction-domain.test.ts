import assert from "node:assert/strict";
import test from "node:test";
import { carouselExtractionSchema, extractionFingerprint, titleValueSchema, validateComponentEdit } from "./carousel-extraction-domain";

const evidence = { slideNumbers: [2], sourceText: "A traveller visited.", confidence: "high" as const };
export const extractionFixture = {
  schemaVersion: 1 as const, language: "English",
  slides: [
    { number: 1, sourceMediaAssetId: "cover", rawText: "Saint — dates — place — tradition" },
    { number: 2, sourceMediaAssetId: "body", rawText: "A traveller visited." }
  ],
  titleSlide: Object.fromEntries(["saintName", "dates", "location", "traditions"].map(field =>
    [field, { rawText: field, proposedValue: field, confidence: "high" as const }])) as {
      saintName: { rawText: string; proposedValue: string; confidence: "high" };
      dates: { rawText: string; proposedValue: string; confidence: "high" };
      location: { rawText: string; proposedValue: string; confidence: "high" };
      traditions: { rawText: string; proposedValue: string; confidence: "high" };
    },
  sections: [{ id: "visit", title: "The visitor", bodyMarkdown: "A traveller visited.", evidence }],
  images: [{ id: "portrait", sourceMediaAssetId: "body", slideNumber: 2, sectionId: "visit",
    caption: "The visitor", altText: null, evidence }],
  stories: [{ id: "visitor", title: "A visitor", kind: "anecdote" as const, sectionIds: ["visit"],
    bodyMarkdown: "A traveller visited.", standaloneReason: "A complete encounter.", contextNeeded: null, imageIds: ["portrait"], evidence }],
  warnings: []
};

test("source fingerprints survive JSON storage and detect changes in post dates", () => {
  const snapshot = { b: "value", a: new Date("2025-07-28T12:00:00Z") };
  assert.equal(extractionFingerprint(snapshot), extractionFingerprint(JSON.parse(JSON.stringify(snapshot))));
  assert.notEqual(extractionFingerprint(snapshot), extractionFingerprint({ ...snapshot, a: new Date("2025-07-29T12:00:00Z") }));
});

test("reject detached story and image references and title-slide body evidence", () => {
  assert.ok(carouselExtractionSchema.safeParse(extractionFixture).success);
  const invalid = structuredClone(extractionFixture);
  invalid.stories[0].sectionIds = ["absent"];
  assert.equal(carouselExtractionSchema.safeParse(invalid).success, false);
  invalid.stories[0].sectionIds = ["visit"];
  invalid.images[0].sourceMediaAssetId = "cover";
  assert.equal(carouselExtractionSchema.safeParse(invalid).success, false);
  invalid.images[0].sourceMediaAssetId = "body";
  invalid.sections[0].evidence.slideNumbers = [1];
  assert.equal(carouselExtractionSchema.safeParse(invalid).success, false);
});

test("component edits preserve identity and validate image bounds", () => {
  const document = carouselExtractionSchema.parse(extractionFixture);
  assert.throws(() => validateComponentEdit(document, "section:visit", { ...document.sections[0], id: "other" }));
  assert.throws(() => validateComponentEdit(document, "image:portrait", {
    ...document.images[0], crop: { x: 0.9, y: 0, width: 0.2, height: 1 }
  }));
  assert.equal(titleValueSchema.parse(validateComponentEdit(document, "metadata:location", {
    rawText: "place", proposedValue: "Reviewed place", confidence: "medium"
  })).proposedValue, "Reviewed place");
});
