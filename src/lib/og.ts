import type { Metadata } from "next";
import type { Catalog } from "./catalog-build";
import { SITE_NAME } from "./paths";

/** Share-image source: World Cup originals are multi-megabyte, so they use the resized /og copy. */
export function ogImageFor(src: string | null | undefined) {
  if (!src) return "/images/logo.png";
  const m = src.match(/^\/images\/kits\/(.+)\.(jpe?g|png)$/i);
  return m ? `/og/kits/${m[1]}.jpg` : src;
}

/** First real product photo of a team (or of any team matched by `filter`). */
export function teamImage(c: Catalog, filter: (teamSlug: string | null) => boolean) {
  const p = c.products.find((x) => x.kind === "jersey" && x.status !== "draft" && x.images.front && filter(x.teamSlug));
  return p?.images.front ?? null;
}

/**
 * Full Open Graph block. A page-level `openGraph` replaces the root one entirely in Next.js,
 * so site name, locale and image must be repeated on every page that sets its own.
 */
export function openGraph(title: string, description: string, url: string, image?: string | null): NonNullable<Metadata["openGraph"]> {
  return { title: `${title} | ${SITE_NAME}`, description, url, siteName: SITE_NAME, locale: "sr_RS", type: "website", images: [ogImageFor(image)] };
}
