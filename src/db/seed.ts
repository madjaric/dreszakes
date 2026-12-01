import { sql } from "drizzle-orm";
import { WC_TEAMS, FAN_SIZES, PLAYER_SIZES, MYSTERY_SIZES } from "@seed/teams";
import { KIT_IMAGES } from "@seed/kitImages";
import { CLUB_LEAGUES, CLUB_SEASON, slugify } from "@seed/clubs";
import { leagues, products, settings, teams, type KitType, type Version } from "./schema";
import type { Db } from "./client";

// Prices carried over unchanged from the existing live store.
const FAN_PRICE = 4200;
const PLAYER_PRICE = 4500;
const MYSTERY_PRICE = 3000;

const VERSION_LABEL: Record<Version, string> = { fan: "Fan Version", player: "Player Version" };
const TYPE_LABEL: Record<KitType, string> = { home: "Domaći", away: "Gostujući", third: "Treći" };

const VERSION_SENTENCE: Record<Version, string> = {
  player:
    " Player verzija donosi atletski slim kroj i premium lagani materijal identičan onome koji nose profesionalci na terenu.",
  fan: " Fan verzija nudi udoban regularni kroj i izdržljiv materijal — savršen za navijanje i svakodnevno nošenje.",
};

export const DEFAULT_SETTINGS = {
  whatsappNumber: "381668128438",
  deliveryText: "Dostava 10-14 radnih dana",
  freeShipping: true,
  /** Buy N jerseys → free Mystery Dres. 0 disables the promo. */
  freeMysteryAt: 4,
  instagramUrl: "https://www.instagram.com/dreszakes/",
  instagramHandle: "@dreszakes",
  /** Team slugs shown on the homepage 3D rail, in order. */
  hangerTeams: ["argentina", "brazil", "france", "portugal", "engleska", "nemacka", "spanija", "hrvatska", "holandija"],
};
export type SiteSettings = typeof DEFAULT_SETTINGS;

/** Seeds an empty database. Never touches a database that already has leagues. */
export async function seedIfEmpty(db: Db) {
  const existing = await db.select({ n: sql<number>`count(*)::int` }).from(leagues);
  if ((existing[0]?.n ?? 0) > 0) return false;

  // --- World Cup 2026: existing live catalog, preserved 1:1 (slugs, prices, copy, photos).
  const [wc] = await db
    .insert(leagues)
    .values({
      slug: "world-cup",
      name: "Svetsko prvenstvo 2026",
      kind: "national",
      tagline: "48 reprezentacija. Domaći i gostujući dresovi.",
      theme: "worldcup",
      status: "active",
      sort: 0,
    })
    .returning();

  const wcTeams = await db
    .insert(teams)
    .values(
      WC_TEAMS.map((t, i) => ({
        slug: t.id,
        name: t.name,
        kind: "national" as const,
        leagueId: wc.id,
        conf: t.conf,
        flag: t.flag,
        colors: { home: t.home, away: t.away },
        sort: i,
      })),
    )
    .returning();
  const teamIdBySlug = new Map(wcTeams.map((t) => [t.slug, t.id]));

  const wcProducts = WC_TEAMS.flatMap((t, ti) =>
    (["home", "away"] as const).flatMap((type) =>
      (["fan", "player"] as const).map((version) => {
        const typeSr = TYPE_LABEL[type];
        const vLabel = VERSION_LABEL[version];
        const seoTitle = `${t.name} Dres 2026 — ${typeSr} ${vLabel} | Dres za Keš`.slice(0, 60);
        const seoDescription = (
          `${t.name} dres 2026 (${typeSr.toLowerCase()}, ${vLabel.toLowerCase()}) za Svetsko prvenstvo. ` +
          `Fudbalski dres reprezentacije ${t.name}, vrhunski kvalitet. Dostava širom Srbije 10-14 radnih dana.`
        ).slice(0, 160);
        return {
          slug: `${t.id}-${type}-${version}`,
          teamId: teamIdBySlug.get(t.id)!,
          kind: "jersey" as const,
          season: "2026",
          kitType: type,
          version,
          title: `${t.name} ${typeSr} Dres 2026 — ${vLabel}`,
          description: (type === "home" ? t.descHome : t.descAway) + VERSION_SENTENCE[version],
          price: version === "fan" ? FAN_PRICE : PLAYER_PRICE,
          status: "active" as const,
          sizes: [...(version === "fan" ? FAN_SIZES : PLAYER_SIZES)],
          personalization: true,
          images: { front: KIT_IMAGES[t.id]?.[type] ?? null },
          seoTitle,
          seoDescription,
          sort: ti * 10 + (type === "home" ? 0 : 2) + (version === "fan" ? 0 : 1),
        };
      }),
    ),
  );
  for (let i = 0; i < wcProducts.length; i += 50) {
    await db.insert(products).values(wcProducts.slice(i, i + 50));
  }

  // --- Mystery Dres: existing product, preserved.
  await db.insert(products).values({
    slug: "mystery-dres",
    kind: "mystery",
    season: "2026/27",
    title: "Mystery Dres",
    description: "Nasumični fudbalski dres iz naše kolekcije. Nikad ne znaš šta dobijaš.",
    price: MYSTERY_PRICE,
    status: "active",
    sizes: [...MYSTERY_SIZES],
    personalization: false,
    images: {},
    seoTitle: "Mystery Dres — dres iznenađenja | Dres za Keš",
    seoDescription:
      "Mystery Dres: nasumični fudbalski dres iz naše kolekcije po ceni od 3.000 RSD. Izaberi veličinu, a dres je iznenađenje.",
    sort: 0,
  });

  // --- Club collections 2026/27: structure only. Drafts with no price, photo or description.
  let li = 1;
  for (const lg of CLUB_LEAGUES) {
    const [league] = await db
      .insert(leagues)
      .values({
        slug: lg.slug,
        name: lg.name,
        kind: "club",
        country: lg.country,
        theme: lg.theme,
        status: "coming_soon",
        sort: li++,
      })
      .returning();
    const clubRows = await db
      .insert(teams)
      .values(
        lg.clubs.map((name, i) => ({
          slug: slugify(name),
          name,
          kind: "club" as const,
          leagueId: league.id,
          colors: {},
          sort: i,
        })),
      )
      .returning();
    const drafts = clubRows.flatMap((club) =>
      (["home", "away", "third"] as const).flatMap((type, ki) =>
        (["fan", "player"] as const).map((version, vi) => ({
          slug: `${club.slug}-${type}-2627-${version}`,
          teamId: club.id,
          kind: "jersey" as const,
          season: CLUB_SEASON,
          kitType: type,
          version,
          title: `${club.name} ${TYPE_LABEL[type]} Dres 26/27 — ${VERSION_LABEL[version]}`,
          status: "draft" as const,
          sizes: [],
          personalization: false,
          images: {},
          sort: ki * 2 + vi,
        })),
      ),
    );
    await db.insert(products).values(drafts);
  }

  await db.insert(settings).values({ key: "site", value: DEFAULT_SETTINGS });
  return true;
}
