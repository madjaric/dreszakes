import type { KitColors, KitType, ProductImages, ProductStatus, TeamColors, Version } from "@/db/schema";

export type { KitColors, KitType, ProductImages, ProductStatus, TeamColors, Version };

export type CatalogLeague = {
  id: number;
  slug: string;
  name: string;
  kind: "club" | "national";
  country: string | null;
  tagline: string | null;
  theme: string;
  status: "active" | "coming_soon";
};

export type CatalogTeam = {
  id: number;
  slug: string;
  name: string;
  kind: "club" | "national";
  leagueSlug: string | null;
  leagueName: string | null;
  conf: string | null;
  flag: string | null;
  colors: TeamColors;
  path: string;
};

export type CatalogProduct = {
  id: number;
  slug: string;
  kind: "jersey" | "mystery";
  season: string;
  kitType: KitType | null;
  version: Version | null;
  retro: boolean;
  title: string;
  description: string | null;
  price: number | null;
  status: ProductStatus;
  sizes: string[];
  personalization: boolean;
  images: ProductImages;
  seoTitle: string | null;
  seoDescription: string | null;
  featured: boolean;
  teamSlug: string | null;
  teamName: string | null;
  teamKind: "club" | "national" | null;
  flag: string | null;
  conf: string | null;
  leagueSlug: string | null;
  leagueName: string | null;
  colors: KitColors | null;
  path: string;
  createdAt: string;
  updatedAt: string;
};

/** Minimal shape sent to client components (cards, rail, search). */
export type ProductCardData = Pick<
  CatalogProduct,
  | "slug" | "kind" | "title" | "price" | "status" | "sizes" | "season" | "kitType" | "version"
  | "teamName" | "teamSlug" | "flag" | "leagueName" | "colors" | "path" | "personalization"
> & { image: string | null; imageAlt: string | null };

export function toCard(p: CatalogProduct): ProductCardData {
  return {
    slug: p.slug, kind: p.kind, title: p.title, price: p.price, status: p.status, sizes: p.sizes,
    season: p.season, kitType: p.kitType, version: p.version, teamName: p.teamName, teamSlug: p.teamSlug,
    flag: p.flag, leagueName: p.leagueName, colors: p.colors, path: p.path, personalization: p.personalization,
    image: p.images.front ?? p.images.gallery?.[0] ?? null,
    imageAlt: p.images.back ?? p.images.gallery?.[1] ?? p.images.side ?? p.images.detail ?? null,
  };
}
