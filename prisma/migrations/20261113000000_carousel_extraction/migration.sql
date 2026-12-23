CREATE TABLE "CarouselExtraction" (
  "id" TEXT NOT NULL,
  "instagramItemId" TEXT NOT NULL,
  "saintId" TEXT NOT NULL,
  "clientRequestId" TEXT NOT NULL,
  "inputFingerprint" TEXT NOT NULL,
  "sourceFingerprint" TEXT NOT NULL,
  "sourceSnapshot" JSONB NOT NULL,
  "extractor" JSONB NOT NULL,
  "rawOutput" JSONB NOT NULL,
  "document" JSONB NOT NULL,
  "createdById" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "CarouselExtraction_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "CarouselExtraction_instagramItemId_fkey" FOREIGN KEY ("instagramItemId") REFERENCES "InstagramItem"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "CarouselExtraction_saintId_fkey" FOREIGN KEY ("saintId") REFERENCES "Saint"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "CarouselExtraction_clientRequestId_key" ON "CarouselExtraction"("clientRequestId");
CREATE INDEX "CarouselExtraction_saintId_createdAt_id_idx" ON "CarouselExtraction"("saintId", "createdAt", "id");
CREATE INDEX "CarouselExtraction_instagramItemId_createdAt_id_idx" ON "CarouselExtraction"("instagramItemId", "createdAt", "id");
CREATE TABLE "CarouselExtractionReview" (
  "id" TEXT NOT NULL,
  "extractionId" TEXT NOT NULL,
  "componentKey" TEXT NOT NULL,
  "version" INTEGER NOT NULL,
  "decision" TEXT NOT NULL,
  "editedValue" JSONB,
  "note" TEXT,
  "clientRequestId" TEXT NOT NULL,
  "inputFingerprint" TEXT NOT NULL,
  "reviewer" JSONB NOT NULL,
  "reviewedById" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "CarouselExtractionReview_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "CarouselExtractionReview_extractionId_fkey" FOREIGN KEY ("extractionId") REFERENCES "CarouselExtraction"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "CarouselExtractionReview_version_check" CHECK ("version" > 0),
  CONSTRAINT "CarouselExtractionReview_decision_check" CHECK ("decision" IN ('pending', 'approved', 'rejected'))
);
CREATE UNIQUE INDEX "CarouselExtractionReview_clientRequestId_key" ON "CarouselExtractionReview"("clientRequestId");
CREATE UNIQUE INDEX "CarouselExtractionReview_extractionId_componentKey_version_key" ON "CarouselExtractionReview"("extractionId", "componentKey", "version");
