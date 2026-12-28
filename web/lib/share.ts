import type { Metadata } from "next";
import { getArt } from "@/lib/library";
import type { Picture } from "@/lib/library/schema";
import { SITE } from "./site";

/** The pages that lead on. Each has a banner with its headline, 1200 × 630, drawn on /design/cards. */
export const BANNERS = ["home", "saints", "stories", "journal", "traditions", "map", "experiences", "ashtavinayak", "lotus-pond", "twelve-forests", "constellation", "lives-intertwined", "timeline", "about"] as const;
export type Banner = (typeof BANNERS)[number];
export const hasBanner = (name: string): name is Banner => (BANNERS as readonly string[]).includes(name);

/**
 * What a link to a page shows when somebody sends it on: its banner, its picture, or the banner of Home where it has neither. It comes
 * from the image service, which gives a JPEG to whoever does not say that they can read more. Next replaces this part of the metadata
 * as a whole, so every page says the name of the site again.
 */
export async function shared(of: Banner | Picture = "home"): Promise<Metadata["openGraph"]> {
  const { src, width, height, alt } = typeof of === "string" ? await getArt(`/art/cards/${of}.webp`) : of;
  // Two of the widths the service makes. A banner comes as it is. Our largest prints have 320 KB at 1080, and WhatsApp takes up to 600.
  const asked = typeof of === "string" ? 1200 : 1080, wide = Math.min(width, asked);
  const url = `/_next/image?url=${encodeURIComponent(src)}&w=${asked}&q=75`;
  return { type: "website", siteName: SITE.name, images: [{ url, width: wide, height: Math.round((wide * height) / width), alt }] };
}
