import type { Metadata } from "next";
import { getCatalog, relatedProducts, type Catalog } from "@/lib/catalog";
import { KIT_LABEL, sizeRange } from "@/lib/format";
import { abs, leaguePath } from "@/lib/paths";
import { toCard, type CatalogProduct } from "@/lib/types";
import ProductCard from "../ProductCard";
import ProductView, { type VariantLink } from "./ProductView";
import RecentlyViewed from "./RecentlyViewed";
import { openGraph } from "@/lib/og";

function crumbs(c: Catalog, p: CatalogProduct) {
  const out = [{ name: "Početna", href: "/" }];
  if (p.kind === "mystery") return [...out, { name: "Mystery Dres", href: p.path }];
  if (p.teamKind === "club") out.push({ name: "Klubovi", href: "/klubovi" });
  if (p.leagueSlug) out.push({ name: p.teamKind === "national" ? "SP 2026" : (p.leagueName ?? ""), href: leaguePath(p.leagueSlug) });
  const team = c.teams.find((t) => t.slug === p.teamSlug);
  if (team) out.push({ name: team.name, href: team.path });
  out.push({ name: [p.kitType ? KIT_LABEL[p.kitType] : "", p.version === "player" ? "Player" : p.version === "fan" ? "Fan" : ""].filter(Boolean).join(" ") || p.title, href: p.path });
  return out;
}

/** Variant notes that make two products of the same kit distinct (long sleeve, goalkeeper…). */
const variantNote = (p: CatalogProduct) => {
  const suffix = p.title.includes(" · ") ? p.title.split(" · ").slice(1).join(" · ") : "";
  return [/Golmanski/.test(p.title) ? "golmanski" : "", suffix].filter(Boolean).join(" · ");
};

export { ogImageFor } from "@/lib/og";
import { ogImageFor } from "@/lib/og";

/** Factual description built only from catalog data (no invented specifications). */
function describe(p: CatalogProduct) {
  if (p.seoDescription) return p.seoDescription;
  const parts = [`${p.title}.`];
  if (p.leagueName) parts.push(`${p.leagueName}, sezona ${p.season}.`);
  if (p.status === "active" && p.sizes.length) parts.push(`Veličine ${sizeRange(p.sizes)}.`);
  else parts.push("Veličine na upit.");
  parts.push("Poručivanje putem WhatsApp-a, dostava širom Srbije.");
  return parts.join(" ").slice(0, 170);
}

export function productMetadata(p: CatalogProduct): Metadata {
  const title = (p.seoTitle ?? p.title).replace(/\s*\|\s*Dres za Keš$/, "");
  const description = describe(p);
  return {
    title,
    description,
    alternates: { canonical: p.path },
    // Published products with real photographs are indexable even while sizes are on request.
    ...(p.status === "active" || p.images.front ? {} : { robots: { index: false, follow: true } }),
    openGraph: openGraph(title, description, p.path, p.images.front),
  };
}

function variants(c: Catalog, p: CatalogProduct) {
  if (!p.teamSlug || p.kind !== "jersey") return { versions: [] as VariantLink[], kits: [] as VariantLink[] };
  const same = c.products.filter((x) => x.teamSlug === p.teamSlug && x.kind === "jersey" && x.status !== "draft");
  const note = variantNote(p);
  const versions = same
    .filter((x) => x.kitType === p.kitType && variantNote(x) === note && x.season === p.season && x.version)
    .sort((a, b) => (a.version === "fan" ? 0 : 1) - (b.version === "fan" ? 0 : 1))
    .map((x) => ({ slug: x.slug, path: x.path, label: x.version === "fan" ? "Fan verzija" : "Player verzija", price: x.price, current: x.slug === p.slug }));
  // One entry per other kit/variant of the club, preferring the same version as this product.
  const groups = new Map<string, CatalogProduct[]>();
  for (const x of same) {
    const key = `${x.kitType}|${variantNote(x)}|${x.season}`;
    if (key === `${p.kitType}|${note}|${p.season}`) continue;
    groups.set(key, [...(groups.get(key) ?? []), x]);
  }
  const kits = [...groups.values()]
    .map((g) => g.find((x) => x.version === p.version) ?? g[0])
    .slice(0, 10)
    .map((x) => ({
      slug: x.slug, path: x.path, price: x.price, current: false, image: x.images.front ?? x.images.gallery?.[0] ?? null,
      label: [x.kitType ? KIT_LABEL[x.kitType] : null, x.version === "fan" ? "Fan" : x.version === "player" ? "Player" : null, variantNote(x) || null].filter(Boolean).join(" · "),
    }));
  return { versions: versions.length > 1 ? versions : [], kits };
}

export default async function ProductPage({ p }: { p: CatalogProduct }) {
  const c = await getCatalog();
  const cr = crumbs(c, p);
  const related = relatedProducts(c, p, 4).filter((x) => x.teamSlug !== p.teamSlug).map(toCard);
  const { versions, kits } = variants(c, p);
  const facts = [
    p.teamName && { k: p.teamKind === "national" ? "Reprezentacija" : "Klub", v: p.teamName },
    p.leagueName && { k: "Kolekcija", v: p.leagueName },
    { k: "Sezona", v: p.season },
    p.kitType && { k: "Garnitura", v: KIT_LABEL[p.kitType] },
    p.version && { k: "Verzija", v: p.version === "fan" ? "Fan (regularni kroj)" : "Player (atletski kroj)" },
    { k: "Veličine", v: p.status === "active" && p.sizes.length ? sizeRange(p.sizes) : "Na upit" },
  ].filter(Boolean) as { k: string; v: string }[];

  const ld: Record<string, unknown>[] = [
    { "@type": "BreadcrumbList", itemListElement: cr.map((x, i) => ({ "@type": "ListItem", position: i + 1, name: x.name, item: abs(x.href) })) },
  ];
  // Every published product with a real price gets Product markup. Availability is only stated for
  // purchasable products (made to order → BackOrder); "na upit" models carry the price without a stock claim.
  if (p.status !== "draft" && p.price != null) {
    const photos = [...new Set([p.images.front, ...(p.images.gallery ?? [])].filter(Boolean) as string[])].slice(0, 6).map((x) => abs(ogImageFor(x)));
    const buyable = p.status === "active" && p.sizes.length > 0;
    // Shipping exactly as the product page states it: free (site setting) and the delivery days from the
    // delivery text ("Dostava 10-14 radnih dana"). Omitted when either fact is missing.
    const days = c.settings.deliveryText.match(/(\d+)\s*[-–]\s*(\d+)/);
    const shipping = c.settings.freeShipping && days ? {
      "@type": "OfferShippingDetails",
      shippingRate: { "@type": "MonetaryAmount", value: 0, currency: "RSD" },
      shippingDestination: { "@type": "DefinedRegion", addressCountry: "RS" },
      deliveryTime: { "@type": "ShippingDeliveryTime", transitTime: { "@type": "QuantitativeValue", minValue: Number(days[1]), maxValue: Number(days[2]), unitCode: "DAY" } },
    } : null;
    ld.push({
      "@type": "Product",
      name: p.title,
      description: describe(p),
      image: photos.length ? photos : [abs("/images/logo.png")],
      sku: p.slug,
      category: "Fudbalski dresovi",
      ...(buyable ? { size: p.sizes } : {}),
      offers: {
        "@type": "Offer",
        url: abs(p.path),
        priceCurrency: "RSD",
        price: p.price,
        ...(buyable ? { availability: "https://schema.org/BackOrder" } : {}),
        seller: { "@id": abs("/#organization") },
        ...(shipping ? { shippingDetails: shipping } : {}),
      },
    });
  }

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({ "@context": "https://schema.org", "@graph": ld }) }} />
      <ProductView p={{ ...toCard(p), description: p.description, images: p.images, crumbs: cr, facts, versions, kits }} />
      {related.length > 0 && (
        <section className="border-t border-line py-14 md:py-16" aria-labelledby="h-related">
          <div className="shell">
            <h2 id="h-related" className="display display-md">Slični dresovi</h2>
            <div className="mt-7 grid grid-cols-2 gap-x-3 gap-y-8 sm:gap-x-4 md:gap-x-6 lg:grid-cols-4">
              {related.map((x) => <ProductCard key={x.slug} p={x} sizes="(max-width: 1024px) 50vw, 25vw" />)}
            </div>
          </div>
        </section>
      )}
      <RecentlyViewed current={p.slug} />
    </>
  );
}
