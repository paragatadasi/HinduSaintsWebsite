import { availableParallelism } from "node:os";
import type { NextConfig } from "next";
import moved from "./content/moved.json";
import { stage } from "./lib/stage";

/** Where the pictures and films of the archive lie: with the app that holds the CMS, whichever address it has (docs/going-live.md). */
const mediaOrigin = process.env.MEDIA_ORIGIN ?? "https://hindusaints.org";

const config: NextConfig = {
  // Every page is built once and served from there. Next 17 works this way without these two lines.
  cacheComponents: true,
  partialPrefetching: true,
  experimental: {
    // Pages wait for their record instead of showing an empty frame first, so Next must not warn about it.
    instantInsights: { validationLevel: "manual-warning" },
    // A build draws more than two thousand pages. Half of the processors stay free for the other websites on the server.
    cpus: Math.ceil(availableParallelism() / 2)
  },
  typedRoutes: true,
  poweredByHeader: false,
  // It would lie on the ribbon in every screenshot.
  devIndicators: false,
  redirects: async () => [
    // Films are large. The browser fetches them where they lie, instead of having them carried through this server.
    { source: "/media/instagram-video/:path*", destination: `${mediaOrigin}/media/instagram-video/:path*`, permanent: false },
    // Addresses of the first website that people have saved.
    { source: "/places", destination: "/map", permanent: true },
    // The constellation had two names on the first day of this website.
    { source: "/lives-intertwined", destination: "/experiences/constellation", permanent: true },
    { source: "/sampradayas/:slug*", destination: "/traditions/:slug*", permanent: true },
    // What stood there twice now has one page. What nobody belongs to any more leads to the list, until somebody does again.
    ...Object.entries(moved).flatMap(([kind, addresses]) => Object.entries(addresses).map(([old, now]) => (
      { source: `/${kind}/${old}/:part*`, destination: now ? `/${kind}/${now}/:part*` : kind === "places" ? "/map" : `/${kind}`, permanent: Boolean(now) }
    ))),
    ...Object.entries(moved.saints).map(([old, now]) => ({ source: `/sit/${old}`, destination: `/sit/${now}`, permanent: true })),
    { source: "/saints/random", destination: "/encounter", permanent: true },
    // Its search was the list of saints with a question. The CMS still asks that way, in its header.
    { source: "/saints", has: [{ type: "query", key: "q" }], destination: "/search", permanent: true },
    // Places had a part of their own in a profile. Now they stand in its opening.
    { source: "/saints/:slug/places", destination: "/saints/:slug", permanent: true }
  ],
  // The archive's pictures are files of the live website. A copy in public/media/ (npm run content:pictures) comes first.
  rewrites: async () => ({ fallback: [{ source: "/media/:path*", destination: `${mediaOrigin}/media/:path*` }] }),
  // The stage is fixed when the site is built. A build with drafts can never forget to ask for the password (proxy.ts).
  env: {
    SITE_STAGE: stage,
    SITE_YEAR: String(new Date().getFullYear()),
    // Whether there is an inbox for notes (lib/feedback/takes.ts).
    SITE_FEEDBACK: stage === "preview" || process.env.FEEDBACK_URL ? "yes" : ""
  },
  // This folder is a project of its own inside the repository.
  turbopack: { root: import.meta.dirname },
  outputFileTracingRoot: import.meta.dirname,
  images: {
    localPatterns: [{ pathname: "/art/**", search: "" }, { pathname: "/media/**", search: "" }],
    formats: ["image/avif", "image/webp"],
    // Two covers or prints beside each other on a phone lie between the usual steps.
    imageSizes: [64, 96, 128, 192, 256, 384, 512],
    // The archive never changes a picture under the same name.
    minimumCacheTTL: 31 * 24 * 60 * 60
  }
};

export default config;
