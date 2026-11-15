import type { Catalog } from "./catalog";
import { toCard, type ProductCardData } from "./types";

export const fold = (s: string) =>
  s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/g, "dj").trim();

export type SearchResult = {
  teams: { name: string; path: string; sub: string; flag: string | null }[];
  products: ProductCardData[];
  suggestions: string[];
};

/** Instant search across teams (clubs + countries), leagues and product names. Diacritics-insensitive. */
export function searchCatalog(c: Catalog, raw: string): SearchResult {
  const q = fold(raw);
  if (q.length < 2) {
    return { teams: [], products: [], suggestions: c.leagues.map((l) => l.name).concat(["Mystery Dres", "Player verzija", "Fan verzija"]) };
  }
  const words = q.split(/\s+/);
  const hit = (hay: string) => words.every((w) => hay.includes(w));
  const starts = (name: string) => fold(name).startsWith(words[0]);

  const teams = c.teams
    .filter((t) => hit(fold(`${t.name} ${t.leagueName ?? ""} ${t.conf ?? ""} ${t.slug}`)))
    .sort((a, b) => Number(starts(b.name)) - Number(starts(a.name)))
    .slice(0, 6)
    .map((t) => ({ name: t.name, path: t.path, sub: t.kind === "national" ? "Reprezentacija" : (t.leagueName ?? "Klub"), flag: t.flag }));

  const products = c.products
    .filter((p) => p.status !== "draft")
    .filter((p) => hit(fold(`${p.title} ${p.teamName ?? ""} ${p.leagueName ?? ""} ${p.conf ?? ""} ${p.version ?? ""} verzija ${p.kind}`)))
    .sort((a, b) => Number(starts(b.teamName ?? b.title)) - Number(starts(a.teamName ?? a.title)))
    .slice(0, 8)
    .map(toCard);

  return { teams, products, suggestions: [] };
}
