import type { Metadata } from "next";
import type { Picture } from "@/lib/library/schema";
import { SITE } from "./site";

/**
 * What a link to a page shows when somebody sends it on. Next replaces this part of the metadata as a whole, so a page
 * with a picture of its own has to say the name of the site again.
 */
export const shared = (picture?: Picture): Metadata["openGraph"] => ({
  type: "website",
  siteName: SITE.name,
  images: picture && [{ url: picture.src, width: picture.width, height: picture.height, alt: picture.alt }]
});
