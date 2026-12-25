import type { MetadataRoute } from "next";
import { getSiteUrl } from "@/lib/seo";

// The address of the site is known on the server only, not while the image is built.
export const dynamic = "force-dynamic";

export default function robots(): MetadataRoute.Robots {
  const siteUrl = getSiteUrl();

  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/admin", "/museumadmin", "/api/"]
    },
    sitemap: new URL("/sitemap.xml", siteUrl).toString(),
    host: siteUrl.origin
  };
}
