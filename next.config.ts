import type { NextConfig } from "next";

const config: NextConfig = {
  reactStrictMode: true,
  turbopack: { root: __dirname },
  // The build-time catalog snapshot must ship with every server function (see src/lib/catalog.ts).
  outputFileTracingIncludes: { "/*": ["./.catalog/snapshot.json"] },
  serverExternalPackages: ["@electric-sql/pglite", "postgres"],
  experimental: { serverActions: { bodySizeLimit: "12mb" } },
  // Own loader + build-time variants instead of Vercel Image Optimization (quota → 402, blank photos).
  images: {
    loader: "custom",
    loaderFile: "./src/lib/image-loader.ts",
    deviceSizes: [480, 1080],
    imageSizes: [96, 256],
    remotePatterns: [{ protocol: "https", hostname: "*.public.blob.vercel-storage.com" }],
  },
  async headers() {
    return [
      // Any host other than the official domain (vercel.app preview, deployment URLs) is never indexed.
      {
        source: "/:path*",
        missing: [{ type: "host", value: "(www\\.)?dreszakes\\.shop" }],
        headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }],
      },
      {
        source: "/(.*)",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        ],
      },
      // Product photos, hero cutouts and share images. File names are reused when a photo is
      // replaced, so they are cached for a week (and served stale while revalidating), not forever.
      ...["/_v/:path*", "/catalog/:path*", "/hero/:path*", "/og/:path*", "/images/:path*"].map((source) => ({
        source,
        headers: [{ key: "Cache-Control", value: "public, max-age=604800, stale-while-revalidate=2592000" }],
      })),
    ];
  },
};

export default config;
