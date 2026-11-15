import "server-only";
import { unstable_cache } from "next/cache";
import { asc, eq } from "drizzle-orm";
import manifest from "@seed/club-catalog.json";
import { getDb } from "@/db/client";
import { leagues, products, settings, teams } from "@/db/schema";
import { DEFAULT_SETTINGS, type SiteSettings } from "@/db/seed";
import type { CatalogProduct, CatalogLeague, CatalogTeam } from "./types";
import { productPath, teamPath } from "./paths";

export const CATALOG_TAG = "catalog";

export type Catalog = {
  leagues: CatalogLeague[];
  teams: CatalogTeam[];
  products: CatalogProduct[];
  settings: SiteSettings;
};

async function load(): Promise<Catalog> {
  const db = await getDb();
  const [lg, tm, pr, st] = await Promise.all([
    db.select().from(leagues).orderBy(asc(leagues.sort), asc(leagues.id)),
    db.select().from(teams).orderBy(asc(teams.sort), asc(teams.id)),
    db.select().from(products).orderBy(asc(products.sort), asc(products.id)),
    db.select().from(settings).where(eq(settings.key, "site")),
  ]);
  const leagueById = new Map(lg.map((l) => [l.id, l]));
  const teamById = new Map(tm.map((t) => [t.id, t]));

  const catalogTeams: CatalogTeam[] = tm
    .filter((t) => t.status !== "hidden")
    .map((t) => {
      const league = t.leagueId ? leagueById.get(t.leagueId) : undefined;
      return {
        id: t.id,
        slug: t.slug,
        name: t.name,
        kind: t.kind,
        leagueSlug: league?.slug ?? null,
        leagueName: league?.name ?? null,
        conf: t.conf,
        flag: t.flag,
        colors: t.colors ?? {},
        path: teamPath(t.kind, league?.slug ?? null, t.slug),
      };
    });
  const cTeamById = new Map(catalogTeams.map((t) => [t.id, t]));

  const catalogProducts: CatalogProduct[] = pr.flatMap((p) => {
    const team = p.teamId ? cTeamById.get(p.teamId) : undefined;
    if (p.teamId && !team) return [];
    const rawTeam = p.teamId ? teamById.get(p.teamId) : undefined;
    return [
      {
        id: p.id,
        slug: p.slug,
        kind: p.kind,
        season: p.season,
        kitType: p.kitType,
        version: p.version,
        retro: p.retro,
        title: p.title,
        description: p.description,
        price: p.price,
        status: p.status,
        sizes: p.sizes ?? [],
        personalization: p.personalization,
        images: p.images ?? {},
        seoTitle: p.seoTitle,
        seoDescription: p.seoDescription,
        featured: p.featured,
        teamSlug: team?.slug ?? null,
        teamName: team?.name ?? null,
        teamKind: team?.kind ?? null,
        flag: team?.flag ?? null,
        conf: team?.conf ?? null,
        leagueSlug: team?.leagueSlug ?? null,
        leagueName: team?.leagueName ?? null,
        colors: (p.kitType && rawTeam?.colors?.[p.kitType]) || null,
        path: productPath(p.kind, team?.kind ?? null, p.slug),
        createdAt: new Date(p.createdAt).toISOString(),
        updatedAt: new Date(p.updatedAt).toISOString(),
      },
    ];
  });

  return {
    leagues: lg
      .filter((l) => l.status !== "hidden")
      .map((l) => ({
        id: l.id,
        slug: l.slug,
        name: l.name,
        kind: l.kind,
        country: l.country,
        tagline: l.tagline,
        theme: l.theme,
        status: l.status as "active" | "coming_soon",
      })),
    teams: catalogTeams,
    products: catalogProducts,
    settings: { ...DEFAULT_SETTINGS, ...((st[0]?.value as Partial<SiteSettings>) ?? {}) },
  };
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
