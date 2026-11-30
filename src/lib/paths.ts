export const SITE_URL = "https://www.dreszakes.shop";
export const SITE_NAME = "Dres za Keš";
/** Hosts that serve the official, indexable site. Everything else (Vercel preview URLs, localhost) is noindex. */
export const CANONICAL_HOSTS = ["www.dreszakes.shop", "dreszakes.shop"];
export const isCanonicalHost = (host: string | null | undefined) => !!host && CANONICAL_HOSTS.includes(host.split(":")[0].toLowerCase());

/** World Cup product URLs are preserved 1:1 from the previous site: /world-cup/<slug>. */
export function productPath(kind: "jersey" | "mystery", teamKind: "club" | "national" | null, slug: string) {
  if (kind === "mystery") return "/mystery-dres";
  if (teamKind === "national") return `/world-cup/${slug}`;
  return `/dres/${slug}`;
}

export function teamPath(kind: "club" | "national", leagueSlug: string | null, slug: string) {
  if (kind === "national") return `/world-cup/${slug}`;
  return `/klubovi/${leagueSlug}/${slug}`;
}

export const leaguePath = (slug: string) => (slug === "world-cup" ? "/world-cup" : `/klubovi/${slug}`);

export const abs = (path: string) => (path.startsWith("http") ? path : `${SITE_URL}${path}`);
