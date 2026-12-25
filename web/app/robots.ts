import type { MetadataRoute } from "next";
import { SITE } from "@/lib/site";
import { isPreview } from "@/lib/stage";

export default function robots(): MetadataRoute.Robots {
  if (isPreview) return { rules: { userAgent: "*", disallow: "/" } };
  return { rules: { userAgent: "*", allow: "/", disallow: "/journey" }, sitemap: new URL("/sitemap.xml", SITE.address).href };
}
