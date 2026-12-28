import type { MetadataRoute } from "next";
import { choices } from "@/lib/design/choices";
import { SITE } from "@/lib/site";
import { isPreview } from "@/lib/stage";

/** The app with the CMS answers there, at the same address (docs/going-live.md). It has always asked for this. */
const OF_THE_CMS = ["/admin", "/museumadmin", "/api/"];

export default function robots(): MetadataRoute.Robots {
  if (isPreview) return { rules: { userAgent: "*", disallow: "/" } };
  return { rules: { userAgent: "*", allow: "/", disallow: [...OF_THE_CMS, ...(choices.journey ? ["/journey"] : [])] }, sitemap: new URL("/sitemap.xml", SITE.address).href };
}
