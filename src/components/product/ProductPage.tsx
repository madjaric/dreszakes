import type { Metadata } from "next";
import { getCatalog, relatedProducts, type Catalog } from "@/lib/catalog";
import { abs, leaguePath, SITE_NAME } from "@/lib/paths";
import { toCard, type CatalogProduct } from "@/lib/types";
import ProductCard from "../ProductCard";
import ProductView from "./ProductView";
import RecentlyViewed from "./RecentlyViewed";

function crumbs(c: Catalog, p: CatalogProduct) {
  const out = [{ name: "Početna", href: "/" }];
  if (p.kind === "mystery") return [...out, { name: "Mystery Dres", href: p.path }];
  if (p.teamKind === "club") out.push({ name: "Klubovi", href: "/klubovi" });
  if (p.leagueSlug) out.push({ name: p.teamKind === "national" ? "SP 2026" : (p.leagueName ?? ""), href: leaguePath(p.leagueSlug) });
  const team = c.teams.find((t) => t.slug === p.teamSlug);
  if (team) out.push({ name: team.name, href: team.path });
  out.push({ name: [p.kitType === "home" ? "Domaći" : p.kitType === "away" ? "Gostujući" : p.kitType === "third" ? "Treći" : "", p.version === "player" ? "Player" : p.version === "fan" ? "Fan" : ""].filter(Boolean).join(" ") || p.title, href: p.path });
  return out;
}

export function productMetadata(p: CatalogProduct): Metadata {
  const title = (p.seoTitle ?? p.title).replace(/\s*\|\s*Dres za Keš$/, "");
  const description = p.seoDescription ?? p.description ?? `${p.title}. Dostava širom Srbije.`;
  return {
    title,
    description,
    alternates: { canonical: p.path },
    // Published products with real photographs are indexable even while the price is on request.
    robots: p.status === "active" || p.images.front ? undefined : { index: false, follow: true },
    openGraph: { title: `${title} | ${SITE_NAME}`, description, url: p.path, type: "website", images: p.images.front ? [p.images.front] : ["/images/logo.png"] },
  };
}

export default async function ProductPage({ p }: { p: CatalogProduct }) {
  const c = await getCatalog();
  const cr = crumbs(c, p);
  const related = relatedProducts(c, p, 4).map(toCard);
  // Same team, the other kit in the same version — a natural pair, not an invented statistic.
  const pair = c.products.filter((x) => x.status === "active" && x.teamSlug && x.teamSlug === p.teamSlug && x.version === p.version && x.kitType !== p.kitType).map(toCard);

  const ld: Record<string, unknown>[] = [
    {
      "@type": "BreadcrumbList",
      itemListElement: cr.map((x, i) => ({ "@type": "ListItem", position: i + 1, name: x.name, item: abs(x.href) })),
    },
  ];
  if (p.status === "active" && p.price != null) {
    ld.push({
      "@type": "Product",
      name: p.title,
      description: p.seoDescription ?? p.description ?? undefined,
      image: p.images.front ? abs(p.images.front) : undefined,
      sku: p.slug,
      category: "Fudbalski dresovi",
      size: p.sizes,
      offers: {
        "@type": "Offer",
        url: abs(p.path),
        priceCurrency: "RSD",
        price: p.price,
        // Active = price and availability confirmed in the admin panel.
        availability: "https://schema.org/InStock",
        seller: { "@type": "Organization", name: SITE_NAME },
      },
    });
  }

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({ "@context": "https://schema.org", "@graph": ld }) }} />
      <ProductView p={{ ...toCard(p), description: p.description, images: p.images, crumbs: cr }} />

      {pair.length > 0 && (
        <section className="border-t border-line py-16" aria-labelledby="h-pair">
          <div className="shell">
            <h2 id="h-pair" className="display display-md">Upari sa drugim dresom</h2>
            <div className="mt-8 grid grid-cols-2 gap-x-4 gap-y-10 md:gap-x-6 lg:grid-cols-4">
              {pair.map((x) => <ProductCard key={x.slug} p={x} />)}
            </div>
          </div>
        </section>
      )}
      {related.length > 0 && (
        <section className="border-t border-line py-16" aria-labelledby="h-related">
          <div className="shell">
            <h2 id="h-related" className="display display-md">Slični dresovi</h2>
            <div className="mt-8 grid grid-cols-2 gap-x-4 gap-y-10 md:gap-x-6 lg:grid-cols-4">
              {related.map((x) => <ProductCard key={x.slug} p={x} />)}
            </div>
          </div>
        </section>
      )}
      <RecentlyViewed current={p.slug} />
    </>
  );
}
