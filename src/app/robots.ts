import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/paths";

export default function robots(): MetadataRoute.Robots {
  if (process.env.NOINDEX === "1") return { rules: [{ userAgent: "*", disallow: "/" }] };
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/checkout", "/admin", "/api/", "/*?v="] }],
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
