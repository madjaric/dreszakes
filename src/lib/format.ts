import type { KitType, ProductStatus, Version } from "@/db/schema";

export const rsd = (n: number) => `${n.toLocaleString("sr-RS")} RSD`;

export const KIT_LABEL: Record<KitType, string> = { home: "Domaći", away: "Gostujući", third: "Treći" };
export const VERSION_LABEL: Record<Version, string> = { fan: "Fan verzija", player: "Player verzija" };
export const STATUS_LABEL: Record<ProductStatus, string> = {
  active: "Dostupno",
  draft: "U pripremi",
  coming_soon: "Uskoro",
};

export const ALL_SIZES = ["S", "M", "L", "XL", "XXL", "3XL", "4XL"];
/** Every size the catalog can contain, in order. Sizes above XXL are shown only where a product has them. */
export const SIZE_ORDER = ["XS", "S", "M", "L", "XL", "XXL", "3XL", "4XL"];
/** A product's own sizes in display order. Only sizes the product actually has are ever shown. */
export const sortSizes = (sizes: string[]) => [...new Set(sizes)].sort((a, b) => SIZE_ORDER.indexOf(a) - SIZE_ORDER.indexOf(b));
/** Compact range for cards: "S–4XL" when the run is continuous, otherwise the list. */
export function sizeRange(sizes: string[]) {
  const s = sortSizes(sizes);
  if (s.length < 3) return s.join(" · ");
  const idx = s.map((x) => SIZE_ORDER.indexOf(x));
  const continuous = idx.every((v, i) => i === 0 || v === idx[i - 1] + 1);
  return continuous ? `${s[0]}–${s[s.length - 1]}` : s.join(" · ");
}

/** Studio photographs (imported albums) fill their frame; white-background product shots sit on a plate. */
export const isStudioPhoto = (src: string | null | undefined) => !!src && src.startsWith("/catalog/");

/** A published product without a confirmed price is sold by inquiry, not "coming soon". */
export const statusLabel = (p: { status: ProductStatus; image?: string | null; price?: number | null }) =>
  p.status === "coming_soon" && p.image ? (p.price != null ? "Veličine na upit" : "Cena na upit") : STATUS_LABEL[p.status];

export const seasonShort = (s: string) => s.replace(/^20(\d\d)\/(\d\d)$/, "$1/$2");
