import type { Metadata } from "next";
import { getArt } from "@/lib/library";
import type { Picture } from "@/lib/library/schema";
import { SITE } from "./site";

/** Pixels across: one of the widths Next's image service makes. Our largest prints have 320 KB then, and WhatsApp takes up to 600. */
const WIDE = 1080;

/**
 * What a link to a page shows when somebody sends it on: its picture, or the river of Home where it has none. It comes from the image
 * service, which gives a JPEG to whoever does not say that they can read more. Next replaces this part of the metadata as a whole, so
 * every page says the name of the site again.
 */
export async function shared(picture?: Picture): Promise<Metadata["openGraph"]> {
  const { src, width, height, alt } = picture ?? (await getArt("/art/scenes/river.webp")), wide = Math.min(width, WIDE);
  const url = `/_next/image?url=${encodeURIComponent(src)}&w=${WIDE}&q=75`;
  return { type: "website", siteName: SITE.name, images: [{ url, width: wide, height: Math.round((wide * height) / width), alt }] };
}
