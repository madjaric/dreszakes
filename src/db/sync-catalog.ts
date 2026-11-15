import { eq, sql } from "drizzle-orm";
import manifest from "@seed/club-catalog.json";
import { leagues, products, settings, teams, type KitType, type ProductImages, type Version } from "./schema";
import type { Db } from "./client";

type ManifestProduct = {
  slug: string; teamSlug: string; teamName: string; leagueSlug: string; kit: string; version: string;
  title: string; sizes: string[]; price: number | null; gallery: string[];
  variant: { goalkeeper: boolean; long: boolean; noSponsor: boolean; twoStars: boolean; pink: boolean; secondAway?: boolean };
};
type ManifestLeague = { name: string; country: string | null; theme: string };

const KIT_ORDER: Record<string, number> = { home: 0, away: 1, third: 2 };

/**
 * Brings the database in line with seed/club-catalog.json (written by scripts/import-catalog.mjs).
 * Idempotent: keyed by slug, runs only when the manifest version changes, and never overwrites
 * a price, a size list or an Active status that someone has set by hand.
 */
export async function syncClubCatalog(db: Db) {
  const KEY = "club_catalog_version";
  const [cur] = await db.select().from(settings).where(eq(settings.key, KEY));
  if (cur?.value === manifest.version) return false;

  const list = manifest.products as ManifestProduct[];
  const leagueDefs = manifest.leagues as Record<string, ManifestLeague>;

  const leagueId = new Map<string, number>();
  for (const slug of new Set(list.map((p) => p.leagueSlug))) {
    const def = leagueDefs[slug];
    const [row] = await db.select().from(leagues).where(eq(leagues.slug, slug));
    if (row) {
      leagueId.set(slug, row.id);
      // The collection now has real products to show.
      if (row.status === "coming_soon") await db.update(leagues).set({ status: "active" }).where(eq(leagues.id, row.id));
    } else {
      const [{ max }] = await db.select({ max: sql<number>`coalesce(max(${leagues.sort}),0)::int` }).from(leagues);
      const [ins] = await db.insert(leagues).values({ slug, name: def.name, kind: "club", country: def.country, theme: def.theme, status: "active", sort: max + 1 }).returning();
      leagueId.set(slug, ins.id);
    }
  }

  const teamId = new Map<string, number>();
  for (const p of list) {
    if (teamId.has(p.teamSlug)) continue;
    const [row] = await db.select().from(teams).where(eq(teams.slug, p.teamSlug));
    if (row) {
      teamId.set(p.teamSlug, row.id);
    } else {
      const lid = leagueId.get(p.leagueSlug)!;
      const [{ max }] = await db.select({ max: sql<number>`coalesce(max(${teams.sort}),-1)::int` }).from(teams).where(eq(teams.leagueId, lid));
      const [ins] = await db.insert(teams).values({ slug: p.teamSlug, name: p.teamName, kind: "club", leagueId: lid, colors: {}, sort: max + 1 }).returning();
      teamId.set(p.teamSlug, ins.id);
    }
  }

  for (const p of list) {
    const images: ProductImages = { front: p.gallery[0] ?? null, back: p.gallery[1] ?? null, gallery: p.gallery };
    const v = p.variant;
    const sort = KIT_ORDER[p.kit] * 20 + (p.version === "player" ? 10 : 0) + (v.secondAway ? 5 : 0) + (v.long ? 1 : 0) + (v.noSponsor ? 2 : 0) + (v.twoStars ? 3 : 0) + (v.goalkeeper ? 100 : 0) + (v.pink ? 1 : 0);
    const buyable = p.price != null && p.sizes.length > 0;
    const [row] = await db.select().from(products).where(eq(products.slug, p.slug));
    if (row) {
      await db.update(products).set({
        images,
        title: p.title,
        sort,
        price: row.price ?? p.price,
        sizes: row.sizes?.length ? row.sizes : p.sizes,
        status: row.status === "active" ? "active" : buyable || (row.price != null && (row.sizes?.length ?? 0) > 0) ? "active" : "coming_soon",
        updatedAt: new Date(),
      }).where(eq(products.id, row.id));
    } else {
      await db.insert(products).values({
        slug: p.slug, teamId: teamId.get(p.teamSlug)!, kind: "jersey", season: manifest.season,
        kitType: p.kit as KitType, version: p.version as Version, title: p.title,
        price: p.price, sizes: p.sizes, status: buyable ? "active" : "coming_soon", images, sort,
      });
    }
  }

  // Remove products a previous import created that the manifest no longer contains
  // (e.g. after a reclassification). Only rows whose photos live under /catalog/ are touched.
  const keep = new Set(list.map((p) => p.slug));
  const existing = await db.select({ id: products.id, slug: products.slug, images: products.images }).from(products);
  for (const row of existing) {
    if (!keep.has(row.slug) && row.images?.gallery?.[0]?.startsWith("/catalog/")) await db.delete(products).where(eq(products.id, row.id));
  }

  await db.insert(settings).values({ key: KEY, value: manifest.version }).onConflictDoUpdate({ target: settings.key, set: { value: manifest.version } });
  return true;
}
