import type { MetadataRoute } from "next";
import { getCatalog } from "@/lib/catalog";
import { abs, leaguePath } from "@/lib/paths";
import { ARTICLES } from "@/lib/saveti";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const c = await getCatalog();
  const hasRetro = c.products.some((p) => p.retro && p.status !== "draft");
  const statics = ["/", "/prodavnica", "/klubovi", "/vodic-za-velicine", "/dostava-i-narucivanje", "/saveti", "/privatnost", ...(hasRetro ? ["/retro"] : [])];
  return [
    ...statics.map((p) => ({ url: abs(p), changeFrequency: "daily" as const, priority: p === "/" ? 1 : 0.8 })),
    ...c.leagues.map((l) => ({ url: abs(leaguePath(l.slug)), changeFrequency: "daily" as const, priority: 0.9 })),
    ...c.teams.map((t) => ({ url: abs(t.path), changeFrequency: "weekly" as const, priority: 0.7 })),
    ...ARTICLES.map((a) => ({ url: abs(`/saveti/${a.slug}`), lastModified: new Date(a.modified), changeFrequency: "monthly" as const, priority: 0.6 })),
    // Published products with photographs; drafts and photo-less announcements are left out.
    ...c.products.filter((p) => p.status === "active" || (p.status === "coming_soon" && p.images.front)).map((p) => ({ url: abs(p.path), lastModified: new Date(p.updatedAt), changeFrequency: "weekly" as const, priority: 0.7 })),
  ];
}
