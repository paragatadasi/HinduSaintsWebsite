import type { NextConfig } from "next";
import { stage } from "./lib/stage";

const config: NextConfig = {
  // Every page is built once and served from there. Next 17 works this way without these two lines.
  cacheComponents: true,
  partialPrefetching: true,
  // Pages wait for their record instead of showing an empty frame first, so Next must not warn about it.
  experimental: { instantInsights: { validationLevel: "manual-warning" } },
  typedRoutes: true,
  poweredByHeader: false,
  // It would lie on the ribbon in every screenshot.
  devIndicators: false,
  // Addresses of the first website that people have saved.
  redirects: async () => [
    { source: "/places", destination: "/map", permanent: true },
    { source: "/sampradayas/:slug*", destination: "/traditions/:slug*", permanent: true },
    { source: "/saints/random", destination: "/encounter", permanent: true }
  ],
  // The stage is fixed when the site is built. A build with drafts can never forget to ask for the password (proxy.ts).
  env: { SITE_STAGE: stage },
  // This folder is a project of its own inside the repository.
  turbopack: { root: import.meta.dirname },
  outputFileTracingRoot: import.meta.dirname,
  images: {
    localPatterns: [{ pathname: "/art/**", search: "" }],
    remotePatterns: [new URL("https://hindusaints.org/media/**")],
    // The archive never changes a picture under the same name.
    minimumCacheTTL: 31 * 24 * 60 * 60
  }
};

export default config;
