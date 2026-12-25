import type { MetadataRoute } from "next";
import { choices } from "@/lib/design/choices";
import { SITE } from "@/lib/site";
import { isPreview } from "@/lib/stage";

export default function robots(): MetadataRoute.Robots {
  if (isPreview) return { rules: { userAgent: "*", disallow: "/" } };
  return { rules: { userAgent: "*", allow: "/", ...(choices.journey && { disallow: "/journey" }) }, sitemap: new URL("/sitemap.xml", SITE.address).href };
}
