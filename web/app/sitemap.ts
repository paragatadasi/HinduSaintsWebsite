import type { MetadataRoute } from "next";
import { takesFeedback } from "@/lib/feedback/takes";
import { getAddresses } from "@/lib/library";
import { SITE } from "@/lib/site";

const PAGES = ["/", "/stories", "/saints", "/timeline", "/traditions", "/map", "/lives-intertwined", "/experiences", "/experiences/constellation", "/experiences/lotus-pond", "/journal", "/about", ...(takesFeedback ? ["/contact"] : [])];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  return [...PAGES, ...(await getAddresses())].map((address) => ({ url: new URL(address, SITE.address).href }));
}
