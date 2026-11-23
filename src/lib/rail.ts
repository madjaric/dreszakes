import type { ProductCardData } from "@/lib/types";

export const RAIL_TABS = [
  { id: "all", label: "Novo" },
  { id: "home", label: "Domaći" },
  { id: "away", label: "Gostujući" },
  { id: "third", label: "Treći" },
  { id: "player", label: "Player" },
  { id: "fan", label: "Fan" },
] as const;
export type RailTabId = (typeof RAIL_TABS)[number]["id"];
const TABS = RAIL_TABS;
type TabId = RailTabId;

export const match = (p: ProductCardData, t: TabId) =>
  t === "all" ? true : t === "player" || t === "fan" ? p.version === t : p.kitType === t;

/**
 * Server side: the (at most 16) cards of every tab, as slug lists over one de-duplicated card set,
 * so the page ships a few dozen cards instead of the whole season.
 */
export function railData(products: ProductCardData[]) {
  const lists = {} as Record<TabId, string[]>;
  for (const t of TABS) {
    const f = products.filter((p) => match(p, t.id));
    let pick = f;
    // "Novo" shows one kit per team so the rail reads as a collection, not a variant list.
    if (t.id === "all") { const seen = new Set<string>(); pick = f.filter((p) => (p.teamSlug && !seen.has(p.teamSlug) ? (seen.add(p.teamSlug), true) : !p.teamSlug)); }
    if (pick.length) lists[t.id] = pick.slice(0, 16).map((p) => p.slug);
  }
  const used = new Set(Object.values(lists).flat());
  return { cards: products.filter((p) => used.has(p.slug)), lists };
}

