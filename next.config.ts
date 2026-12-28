import type { NextConfig } from "next";

/**
 * The new website (web/) answers at the same address and has /_next/ for itself, so the scripts, styles and resized
 * pictures of this app lie below a path of their own. See "Beside the new website" in docs/deployment.md.
 */
const ownFiles = process.env.NODE_ENV === "production" ? "/cms-static" : "";

const nextConfig: NextConfig = {
  output: "standalone",
  assetPrefix: ownFiles,
  images: { path: `${ownFiles}/_next/image` },
  typedRoutes: true,
  typescript: {
    // `npm run build` has already type checked in its prebuild step, with the
    // native compiler. A direct `next build` still checks types itself.
    ignoreBuildErrors: process.env.npm_lifecycle_event === "build"
  },
  turbopack: {
    // Turbopack is used for development only; see scripts/json-loader.cjs.
    rules: {
      "**/data/**/*.json": { loaders: ["./scripts/json-loader.cjs"], as: "*.js" }
    }
  },
  async headers() {
    const sharedCacheHeaders = [
      {
        key: "Cache-Control",
        value: "public, max-age=0, s-maxage=300, stale-while-revalidate=86400"
      },
      {
        key: "CDN-Cache-Control",
        value: "public, s-maxage=300, stale-while-revalidate=86400"
      },
      {
        key: "Surrogate-Control",
        value: "max-age=300, stale-while-revalidate=86400"
      }
    ];

    return [
      "/",
      "/about",
      "/contact",
      "/map",
      "/saints",
      "/saints/:path*",
      "/traditions",
      "/traditions/:path*",
      "/places/:path*"
    ].map((source) => ({
      source,
      headers: sharedCacheHeaders
    })).concat({
      source: "/archive/:path*",
      headers: [{ key: "X-Robots-Tag", value: "noindex" }]
    });
  },
  async rewrites() {
    return [
      { source: "/cms-static/_next/image", destination: "/_next/image" },
      // The public pages, to compare them with the new website, and for the script that brings their texts there
      // (web/scripts/pull-archive.ts).
      { source: "/archive", destination: "/" },
      { source: "/archive/:kind(about|map|saints|places|traditions)/:path*", destination: "/:kind/:path*" }
    ];
  },
  async redirects() {
    return [
      {
        source: "/admin/museum",
        destination: "/museumadmin",
        permanent: false
      },
      {
        source: "/admin/museum/:path*",
        destination: "/museumadmin/:path*",
        permanent: false
      }
    ];
  }
};

export default nextConfig;
