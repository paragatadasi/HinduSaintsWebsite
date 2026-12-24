export function getInstagramShortcode(url: string) {
  const match = url.match(/instagram\.com\/(?:p|reel)\/([^/?#]+)/i);
  return match?.[1] ?? null;
}

export function getInstagramTypeFromUrl(url: string) {
  if (/instagram\.com\/reel\//i.test(url)) return "reel" as const;
  if (/instagram\.com\/p\//i.test(url)) return "post" as const;
  return "unknown" as const;
}

export function getInstagramCarouselImageUrls(rawPayloadJson: unknown) {
  const raw = getRawPayload(rawPayloadJson);
  const children = getRawPayload(raw?.children);
  const data = Array.isArray(children?.data) ? children.data : [];
  const urls = data
    .map((child) => pickImageUrl(getRawPayload(child)))
    .filter((url): url is string => Boolean(url));

  return Array.from(new Set(urls));
}

export function getInstagramCarouselCoverImageUrl(rawPayloadJson: unknown) {
  const raw = getRawPayload(rawPayloadJson);
  const children = getRawPayload(raw?.children);
  const data = Array.isArray(children?.data) ? children.data : [];
  const firstChild = data.map((child) => getRawPayload(child)).find(Boolean);

  return pickImageUrl(firstChild);
}

export function getInstagramImageUrls(rawPayloadJson: unknown, fallbackUrl?: string | null) {
  const raw = getRawPayload(rawPayloadJson);
  const urls = [
    ...getInstagramCarouselImageUrls(rawPayloadJson),
    pickImageUrl(raw),
    fallbackUrl?.trim() || undefined
  ].filter((url): url is string => Boolean(url));

  return Array.from(new Set(urls));
}

export function getInstagramSlideImageUrls(rawPayloadJson: unknown, fallbackUrl?: string | null) {
  return getInstagramImageUrls(rawPayloadJson, fallbackUrl);
}

/** The still of a post: for a video its thumbnail, never the video file that Instagram lists before it. */
export function getInstagramStillUrl(rawPayloadJson: unknown) {
  const raw = getRawPayload(rawPayloadJson);
  return raw && pickText(raw, isVideo(raw) ? STILL_KEYS : [...STILL_KEYS, ...MEDIA_KEYS]);
}

/** The video of a reel. Instagram leaves it out when the music in it is licensed. */
export function getInstagramVideoUrl(rawPayloadJson: unknown) {
  const raw = getRawPayload(rawPayloadJson);
  if (!raw) return undefined;
  return pickText(raw, isVideo(raw) ? [...VIDEO_KEYS, ...MEDIA_KEYS] : VIDEO_KEYS);
}

type RawPayload = Record<string, unknown>;

/** Instagram uses these for the picture of a picture and for the film of a video. */
const MEDIA_KEYS = ["mediaUrl", "media_url"];
const VIDEO_KEYS = ["videoUrl", "video_url"];
const STILL_KEYS = ["thumbnailUrl", "thumbnail_url", "thumbnail", "imageUrl", "image_url"];

function getRawPayload(value: unknown): RawPayload | undefined {
  return value && typeof value === "object" && !Array.isArray(value) ? value as RawPayload : undefined;
}

function pickImageUrl(raw: RawPayload | undefined) {
  if (!raw) return undefined;
  return pickText(raw, isVideo(raw) ? STILL_KEYS : [...STILL_KEYS, ...MEDIA_KEYS, "url"]);
}

function isVideo(raw: RawPayload) {
  return /video|reel/i.test(pickText(raw, ["media_type", "mediaType", "type"]) ?? "");
}

/** The first of these fields that is filled in, whatever order the payload lists them in. */
function pickText(raw: RawPayload, keys: string[]) {
  const values = new Map(Object.entries(raw).map(([key, value]) => [key.trim().toLowerCase(), value]));
  for (const key of keys) {
    const value = values.get(key.toLowerCase());
    if (typeof value === "string" && value.trim()) return value.trim();
  }
  return undefined;
}
