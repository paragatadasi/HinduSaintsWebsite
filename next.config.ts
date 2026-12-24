import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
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
    }));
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
