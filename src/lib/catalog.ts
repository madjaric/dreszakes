import "server-only";
import { unstable_cache } from "next/cache";
import fs from "node:fs";
import path from "node:path";
import manifest from "@seed/club-catalog.json";
import { getDb } from "@/db/client";
import { buildCatalog, type Catalog } from "./catalog-build";
import type { CatalogProduct } from "./types";

export type { Catalog };
export const CATALOG_TAG = "catalog";

/**
 * Where the storefront reads its catalog from:
 *  - DATABASE_URL set, or local development → the database (admin edits are visible).
 *  - Vercel without DATABASE_URL → .catalog/snapshot.json, written at build time by
 *    scripts/snapshot-catalog.ts from the same seed + import pipeline. This avoids seeding an
 *    in-memory database on every serverless cold start. CATALOG_SOURCE=db|snapshot overrides.
 */
const useSnapshot = () =>
  process.env.CATALOG_SOURCE === "snapshot" || (process.env.CATALOG_SOURCE !== "db" && !!process.env.VERCEL && !process.env.DATABASE_URL);

let snapshot: Catalog | null = null;
function readSnapshot(): Catalog {
  if (!snapshot) snapshot = JSON.parse(fs.readFileSync(path.join(process.cwd(), ".catalog", "snapshot.json"), "utf8")) as Catalog;
  return snapshot;
}

async function load(): Promise<Catalog> {
  if (useSnapshot()) return readSnapshot();
  return buildCatalog(await getDb());
}

/** The cache key includes the import manifest version, so a new import is never served from a stale cache. */
/** The whole storefront catalog, cached and invalidated by the admin panel via CATALOG_TAG. */
export const getCatalog = unstable_cache(load, ["catalog-v3", manifest.version], { tags: [CATALOG_TAG], revalidate: 3600 });

// ---- Derived helpers (pure, operate on the cached catalog) ----

export const isBuyable = (p: CatalogProduct) => p.status === "active" && p.price != null && p.sizes.length > 0;

export async function getProduct(slug: string) {
  const c = await getCatalog();
  return c.products.find((p) => p.slug === slug) ?? null;
}

export async function getTeam(slug: string) {
  const c = await getCatalog();
  return c.teams.find((t) => t.slug === slug) ?? null;
}

export function relatedProducts(c: Catalog, p: CatalogProduct, limit = 4) {
  const sameTeam = c.products.filter((x) => x.teamSlug === p.teamSlug && x.slug !== p.slug && x.status === "active");
  const sameGroup = c.products.filter(
    (x) =>
      x.status === "active" &&
      x.teamSlug !== p.teamSlug &&
      x.kind === "jersey" &&
      (p.teamKind === "national" ? x.conf === p.conf : x.leagueSlug === p.leagueSlug) &&
      x.kitType === "home" &&
      x.version === p.version,
  );
  return [...sameTeam, ...sameGroup].slice(0, limit);
}

/** One card per team: its first active product (home/fan preferred) or, failing that, a draft. */
export function teamCards(c: Catalog, leagueSlug: string) {
  return c.teams
    .filter((t) => t.leagueSlug === leagueSlug)
    .map((t) => {
      const own = c.products.filter((p) => p.teamSlug === t.slug);
      const active = own.filter((p) => p.status === "active");
      const live = own.filter((p) => p.status !== "draft");
      const photo = live.filter((p) => p.images.front);
      const cover = active.find((p) => p.kitType === "home" && p.version === "fan") ?? active[0] ?? photo.find((p) => p.kitType === "home") ?? photo[0] ?? live[0] ?? own[0] ?? null;
      const prices = active.map((p) => p.price).filter((x): x is number => x != null);
      return {
        team: t,
        cover,
        activeCount: active.length,
        count: live.length,
        fromPrice: prices.length ? Math.min(...prices) : null,
        status: active.length ? ("active" as const) : live.length ? ("coming_soon" as const) : ("draft" as const),
        image: cover?.images.front ?? null,
      };
    });
}
