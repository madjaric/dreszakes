import type { MetadataRoute } from "next";
import { headers } from "next/headers";
import { isCanonicalHost, SITE_URL } from "@/lib/paths";

// Only the official domain may be crawled. The same deployment also answers on
// dreszakes-redesign.vercel.app and per-deployment URLs; those get a blocking robots.txt
// (plus an X-Robots-Tag: noindex header from next.config.ts).
export default async function robots(): Promise<MetadataRoute.Robots> {
  const host = (await headers()).get("host");
  if (process.env.NOINDEX === "1" || !isCanonicalHost(host)) return { rules: [{ userAgent: "*", disallow: "/" }] };
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/checkout", "/admin", "/api/", "/*?v="] }],
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
