import { createHash } from "node:crypto";
import { z } from "zod";

const key = z.string().regex(/^[a-zA-Z0-9_-]{1,100}$/);
const text = z.string().max(80000);
const confidence = z.enum(["low", "medium", "high"]);
const slideNumbers = z.array(z.number().int().min(1).max(100)).min(1).max(100);
const evidence = z.object({
  slideNumbers,
  sourceText: text,
  confidence,
  notes: z.string().max(4000).optional()
}).strict();

export const titleValueSchema = z.object({
  rawText: z.string().max(4000),
  proposedValue: z.string().max(4000).nullable(),
  confidence,
  notes: z.string().max(4000).optional()
}).strict();

export const sectionSchema = z.object({
  id: key,
  title: z.string().max(500),
  bodyMarkdown: text,
  evidence
}).strict();

export const extractedImageSchema = z.object({
  id: key,
  sourceMediaAssetId: z.string().min(1).max(200),
  slideNumber: z.number().int().min(2).max(100),
  sectionId: key.nullable(),
  caption: z.string().max(8000).nullable(),
  altText: z.string().max(2000).nullable(),
  // Fractional coordinates locate an illustration within its original slide.
  crop: z.object({
    x: z.number().min(0).max(1),
    y: z.number().min(0).max(1),
    width: z.number().gt(0).max(1),
    height: z.number().gt(0).max(1)
  }).strict().refine(crop => crop.x + crop.width <= 1 && crop.y + crop.height <= 1, "Crop must fit inside the slide.").optional(),
  evidence
}).strict();

export const storySchema = z.object({
  id: key,
  title: z.string().min(1).max(500),
  kind: z.enum(["anecdote", "parable", "narrative"]),
  sectionIds: z.array(key).min(1).max(100),
  bodyMarkdown: text.min(1),
  standaloneReason: z.string().min(1).max(4000),
  contextNeeded: z.string().max(4000).nullable(),
  imageIds: z.array(key).max(100),
  evidence
}).strict();

const extractionObject = z.object({
  schemaVersion: z.literal(1),
  language: z.string().min(1).max(100),
  slides: z.array(z.object({
    number: z.number().int().min(1).max(100),
    sourceMediaAssetId: z.string().min(1).max(200),
    rawText: text
  }).strict()).min(1).max(100),
  titleSlide: z.object({
    saintName: titleValueSchema,
    dates: titleValueSchema,
    location: titleValueSchema,
    traditions: titleValueSchema
  }).strict(),
  sections: z.array(sectionSchema).max(200),
  images: z.array(extractedImageSchema).max(300),
  stories: z.array(storySchema).max(100),
  warnings: z.array(z.string().max(4000)).max(100)
}).strict();

export const carouselExtractionSchema = extractionObject.superRefine((value, context) => {
  const fail = (message: string) => context.addIssue({ code: z.ZodIssueCode.custom, message });
  for (const [label, ids] of [
    ["slide", value.slides.map(slide => String(slide.number))],
    ["slide media", value.slides.map(slide => slide.sourceMediaAssetId)],
    ["section", value.sections.map(section => section.id)],
    ["image", value.images.map(image => image.id)],
    ["story", value.stories.map(story => story.id)]
  ] as const) {
    if (new Set(ids).size !== ids.length) fail(`Duplicate ${label} identifier.`);
  }
  if (!value.slides.some(slide => slide.number === 1)) fail("Include the title slide as slide 1.");
  const numbers = new Set(value.slides.map(slide => slide.number));
  const sections = new Set(value.sections.map(section => section.id));
  const images = new Set(value.images.map(image => image.id));
  for (const component of [...value.sections, ...value.images, ...value.stories]) {
    if (component.evidence.slideNumbers.some(number => number === 1 || !numbers.has(number))) {
      fail("Body evidence must reference included slides after the title slide.");
    }
  }
  for (const image of value.images) {
    if (!value.slides.some(slide => slide.number === image.slideNumber && slide.sourceMediaAssetId === image.sourceMediaAssetId)) {
      fail("Image must reference the media asset for its slide.");
    }
    if (!image.evidence.slideNumbers.includes(image.slideNumber)) fail("Image evidence must include its slide.");
    if (image.sectionId && !sections.has(image.sectionId)) fail("Image section does not exist.");
  }
  for (const story of value.stories) {
    if (story.sectionIds.some(id => !sections.has(id))) fail("Story section does not exist.");
    if (story.imageIds.some(id => !images.has(id))) fail("Story image does not exist.");
  }
});

export type CarouselExtraction = z.infer<typeof carouselExtractionSchema>;
export const extractionInputSchema = z.object({
  clientRequestId: z.string().uuid(),
  instagramItemId: z.string().min(1).max(200),
  saintId: z.string().min(1).max(200),
  sourceFingerprint: z.string().regex(/^[a-f0-9]{64}$/),
  extractor: z.object({
    name: z.string().min(1).max(200),
    version: z.string().min(1).max(200),
    promptVersion: z.string().min(1).max(200)
  }).strict(),
  rawOutput: z.unknown().refine(value => value !== undefined && value !== null, "Preserve the extractor output."),
  document: carouselExtractionSchema
}).strict();

export function extractionComponents(document: CarouselExtraction) {
  return [
    ...Object.entries(document.titleSlide).map(([field, value]) => ({ key: "metadata:" + field, kind: "metadata", value })),
    ...document.sections.map(value => ({ key: "section:" + value.id, kind: "section", value })),
    ...document.images.map(value => ({ key: "image:" + value.id, kind: "image", value })),
    ...document.stories.map(value => ({ key: "story:" + value.id, kind: "story", value }))
  ];
}

export const reviewInputSchema = z.object({
  clientRequestId: z.string().uuid(),
  componentKey: z.string().min(1).max(120),
  expectedVersion: z.number().int().min(0).max(2147483646),
  decision: z.enum(["pending", "approved", "rejected"]),
  editedValue: z.unknown().optional(),
  note: z.string().max(8000).optional()
}).strict();

export function validateComponentEdit(document: CarouselExtraction, componentKey: string, value: unknown) {
  const component = extractionComponents(document).find(component => component.key === componentKey);
  if (!component) throw new z.ZodError([{ code: "custom", path: ["componentKey"], message: "Component does not exist." }]);
  if (component.kind === "metadata") return titleValueSchema.parse(value);
  // Validate references against the full original document, then retain only the edited unit.
  const collection = component.kind === "section" ? "sections" : component.kind === "image" ? "images" : "stories";
  const schema = component.kind === "section" ? sectionSchema : component.kind === "image" ? extractedImageSchema : storySchema;
  const edited = schema.parse(value);
  if (componentKey !== component.kind + ":" + edited.id) throw new z.ZodError([{ code: "custom", path: ["editedValue", "id"], message: "Keep the original component ID." }]);
  carouselExtractionSchema.parse({
    ...document,
    [collection]: document[collection].map(item => item.id === edited.id ? edited : item)
  });
  return edited;
}

export function extractionFingerprint(value: unknown): string {
  const canonical = (value: unknown): unknown => {
    if (value instanceof Date) return value.toISOString();
    if (Array.isArray(value)) return value.map(canonical);
    if (value && typeof value === "object") {
      return Object.fromEntries(Object.entries(value).sort(([a], [b]) => a.localeCompare(b)).map(([key, value]) => [key, canonical(value)]));
    }
    return value;
  };
  return createHash("sha256").update(JSON.stringify(canonical(value))).digest("hex");
}
