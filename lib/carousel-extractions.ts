import { db } from "./db";
import { Prisma } from "./generated/prisma/client";
import {
  carouselExtractionSchema, extractionComponents, extractionFingerprint, extractionInputSchema,
  reviewInputSchema, validateComponentEdit
} from "./carousel-extraction-domain";
import { z } from "zod";

export class CarouselExtractionError extends Error {
  constructor(public status: number, message: string) { super(message); }
}

const confirmedMatches = ["matched", "published"] as const;
export const carouselSourceSelect = {
  id: true, instagramUrl: true, type: true, contentType: true, status: true,
  postedAt: true, captionText: true, firstPageText: true, firstPageMetadata: true, biographySlidesText: true,
  mediaAssets: { orderBy: { sortOrder: "asc" as const }, select: {
    id: true, sortOrder: true, isCover: true, sourceUrl: true, cachedUrl: true, storageKey: true, mediaType: true, updatedAt: true
  } },
  saints: { where: { matchStatus: { in: [...confirmedMatches] } }, orderBy: { saintId: "asc" as const },
    select: { saintId: true, matchStatus: true, isPrimary: true } }
} satisfies Prisma.InstagramItemSelect;

type Source = Prisma.InstagramItemGetPayload<{ select: typeof carouselSourceSelect }>;

export function sourceEnvelope(source: Source) {
  return { source, sourceFingerprint: extractionFingerprint(source) };
}

async function currentSource(tx: Prisma.TransactionClient, instagramItemId: string, saintId: string) {
  const source = await tx.instagramItem.findUnique({ where: { id: instagramItemId }, select: carouselSourceSelect });
  if (!source) throw new CarouselExtractionError(404, "Carousel not found.");
  if (!source.saints.some(match => match.saintId === saintId)) {
    throw new CarouselExtractionError(409, "Confirm the carousel’s saint match before saving an extraction.");
  }
  if (source.status === "ignored" || source.type !== "carousel" || (source.contentType && source.contentType !== "biography")) {
    throw new CarouselExtractionError(400, "Choose an individual saint biography carousel.");
  }
  return sourceEnvelope(source);
}

const json = (value: unknown) => JSON.parse(JSON.stringify(value)) as Prisma.InputJsonValue;

export async function saveCarouselExtraction(raw: unknown, actorId: string) {
  const input = extractionInputSchema.parse(raw);
  const fingerprint = extractionFingerprint(input);
  const replay = (row: Awaited<ReturnType<typeof db.carouselExtraction.findUnique>>) => {
    if (!row || row.inputFingerprint !== fingerprint || row.createdById !== actorId) {
      throw new CarouselExtractionError(409, "This request ID was used for a different extraction.");
    }
    return row;
  };
  const existing = await db.carouselExtraction.findUnique({ where: { clientRequestId: input.clientRequestId } });
  if (existing) return replay(existing);
  try {
    return await db.$transaction(async tx => {
      const current = await currentSource(tx, input.instagramItemId, input.saintId);
      if (current.sourceFingerprint !== input.sourceFingerprint) {
        throw new CarouselExtractionError(409, "The carousel or its saint match changed. Fetch the source again.");
      }
      const media = current.source.mediaAssets;
      for (const slide of input.document.slides) {
        const asset = media.find(asset => asset.id === slide.sourceMediaAssetId);
        if (!asset || asset.sortOrder !== slide.number - 1) {
          throw new CarouselExtractionError(400, "Each slide must reference its original carousel media asset in order.");
        }
      }
      if (input.document.slides.length !== media.length) {
        throw new CarouselExtractionError(400, "Include every cached slide, recording unreadable slides in warnings.");
      }
      return tx.carouselExtraction.create({ data: {
        instagramItemId: input.instagramItemId, saintId: input.saintId,
        clientRequestId: input.clientRequestId, inputFingerprint: fingerprint,
        sourceFingerprint: input.sourceFingerprint, sourceSnapshot: json(current.source),
        extractor: input.extractor, rawOutput: json(input.rawOutput), document: json(input.document), createdById: actorId
      } });
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
  } catch (error) {
    if (error && typeof error === "object" && "code" in error && error.code === "P2002") {
      return replay(await db.carouselExtraction.findUnique({ where: { clientRequestId: input.clientRequestId } }));
    }
    throw error;
  }
}

export const reviewRequestSchema = reviewInputSchema.extend({
  reviewer: z.object({
    kind: z.enum(["agent", "human"]),
    name: z.string().min(1).max(200),
    version: z.string().min(1).max(200),
    instructionsVersion: z.string().min(1).max(200)
  }).strict()
}).strict();

export async function reviewCarouselExtraction(extractionId: string, raw: unknown, actorId: string) {
  const input = reviewRequestSchema.parse(raw);
  const fingerprint = extractionFingerprint({ extractionId, input });
  const replay = (row: Awaited<ReturnType<typeof db.carouselExtractionReview.findUnique>>) => {
    if (!row || row.inputFingerprint !== fingerprint || row.reviewedById !== actorId) {
      throw new CarouselExtractionError(409, "This request ID was used for a different review.");
    }
    return row;
  };
  const existing = await db.carouselExtractionReview.findUnique({ where: { clientRequestId: input.clientRequestId } });
  if (existing) return replay(existing);

  try {
    return await db.$transaction(async tx => {
      const extraction = await tx.carouselExtraction.findUnique({ where: { id: extractionId } });
      if (!extraction) throw new CarouselExtractionError(404, "Extraction not found.");
      const current = await currentSource(tx, extraction.instagramItemId, extraction.saintId);
      if (current.sourceFingerprint !== extraction.sourceFingerprint) {
        throw new CarouselExtractionError(409, "Source evidence changed. Save a fresh extraction before reviewing it.");
      }
      const document = carouselExtractionSchema.parse(extraction.document);
      if (!extractionComponents(document).some(component => component.key === input.componentKey)) {
        throw new CarouselExtractionError(400, "Choose a component in this extraction.");
      }
      const editedValue = input.editedValue === undefined ? undefined
        : validateComponentEdit(document, input.componentKey, input.editedValue);
      const latest = await tx.carouselExtractionReview.findFirst({
        where: { extractionId, componentKey: input.componentKey }, orderBy: { version: "desc" }
      });
      if ((latest?.version ?? 0) !== input.expectedVersion) {
        throw new CarouselExtractionError(409, "This component was reviewed elsewhere. Fetch its latest version.");
      }
      return tx.carouselExtractionReview.create({ data: {
        extractionId, componentKey: input.componentKey, version: input.expectedVersion + 1,
        decision: input.decision, reviewer: input.reviewer,
        ...(editedValue === undefined ? {} : { editedValue: json(editedValue) }),
        note: input.note, clientRequestId: input.clientRequestId, inputFingerprint: fingerprint, reviewedById: actorId
      } });
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
  } catch (error) {
    if (error && typeof error === "object" && "code" in error && error.code === "P2002") {
      const receipt = await db.carouselExtractionReview.findUnique({ where: { clientRequestId: input.clientRequestId } });
      if (receipt) return replay(receipt);
      throw new CarouselExtractionError(409, "This component changed while saving. Fetch its latest version.");
    }
    throw error;
  }
}

export async function readCarouselExtraction(id: string) {
  const row = await db.carouselExtraction.findUnique({ where: { id }, include: {
    reviews: { orderBy: { version: "desc" } }
  } });
  if (!row) throw new CarouselExtractionError(404, "Extraction not found.");
  const document = carouselExtractionSchema.parse(row.document);
  const current = await db.instagramItem.findUnique({ where: { id: row.instagramItemId }, select: carouselSourceSelect });
  const stale = !current || sourceEnvelope(current).sourceFingerprint !== row.sourceFingerprint;
  const components = extractionComponents(document).map(component => {
    const review = row.reviews.find(review => review.componentKey === component.key);
    return { ...component, effectiveValue: review?.editedValue ?? component.value,
      decision: review?.decision ?? "pending", version: review?.version ?? 0, review: review ?? null };
  });
  return { ...row, stale, components };
}
