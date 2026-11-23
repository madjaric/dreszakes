// Pure catalog assembly: database rows → the storefront Catalog object.
// No "server-only" here so the build-time snapshot script can use it too.
import { asc, eq } from "drizzle-orm";
import type { Db } from "@/db/client";
import { leagues, products, settings, teams } from "@/db/schema";
import { DEFAULT_SETTINGS, type SiteSettings } from "@/db/seed";
import type { CatalogLeague, CatalogProduct, CatalogTeam } from "./types";
import { productPath, teamPath } from "./paths";

export type Catalog = {
  leagues: CatalogLeague[];
  teams: CatalogTeam[];
  products: CatalogProduct[];
  settings: SiteSettings;
};

export async function buildCatalog(db: Db): Promise<Catalog> {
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
