"use client";
import Link from "next/link";
import { KIT_LABEL, VERSION_LABEL, rsd, seasonShort, sizeRange, statusLabel } from "@/lib/format";
import type { ProductCardData } from "@/lib/types";
import { useUi } from "@/lib/ui";
import JerseyVisual from "./JerseyVisual";

export function toCartItem(p: ProductCardData, size: string, qty = 1, personalization: { name: string; number: string } | null = null) {
  return {
    slug: p.slug,
    kind: p.kind,
    title: p.title,
    teamName: p.teamName,
    kitLabel: p.kitType ? KIT_LABEL[p.kitType] : null,
    versionLabel: p.version ? VERSION_LABEL[p.version] : null,
    size,
    qty,
    price: p.price ?? 0,
    image: p.image,
    path: p.path,
    personalization,
  };
}

export const isCardBuyable = (p: ProductCardData) => p.status === "active" && p.price != null && p.sizes.length > 0;

export default function ProductCard({ p, priority, sizes }: { p: ProductCardData; priority?: boolean; sizes?: string; large?: boolean }) {
  const setQuick = useUi((s) => s.setQuick);
  const buyable = isCardBuyable(p);
  const linkable = p.status !== "draft";
  const name = p.teamName ?? p.title;
  // Variant notes (long sleeve, no sponsor…) follow the "·" in imported titles.
  const note = p.title.includes(" · ") ? p.title.split(" · ").slice(1).join(" · ") : null;
  const meta = [p.kitType ? KIT_LABEL[p.kitType] : null, p.version ? (p.version === "fan" ? "Fan" : "Player") : null, /Golmanski/.test(p.title) ? "golmanski" : null, note].filter(Boolean).join(" · ");
  // Inquiry items say "Veličine na upit" in the price row; the chip is for other states only.
  const status = p.status !== "active" && !(p.status === "coming_soon" && p.image) ? statusLabel(p) : null;

  const visual = (
    <div className="relative aspect-square overflow-hidden">
      <JerseyVisual src={p.image} alt={p.title} label={p.image ? null : name} sub={p.image ? null : `Sezona ${seasonShort(p.season)}`} sizes={sizes} priority={priority} />
      {p.image && p.imageAlt && (
        <div className="absolute inset-0 opacity-0 transition-opacity duration-500 [@media(hover:hover)]:group-hover:opacity-100" aria-hidden>
          <JerseyVisual src={p.imageAlt} alt="" sizes={sizes} />
        </div>
      )}
      {status && <span className="chip absolute left-2.5 top-2.5">{status}</span>}
    </div>
  );

  return (
    <article className="group relative flex flex-col">
      <div className="relative">
        {linkable ? <Link href={p.path} aria-label={p.title} className="block">{visual}</Link> : visual}
        {buyable && (
          <button
            type="button" onClick={() => setQuick(p)} aria-label={`Brzo dodaj u korpu: ${p.title}`}
            className="absolute bottom-2 right-2 grid h-11 w-11 place-items-center bg-ink/90 text-lg leading-none backdrop-blur-sm transition-[background,color,width] duration-300 hover:bg-lime hover:text-ink [@media(hover:hover)]:md:bottom-0 [@media(hover:hover)]:md:right-0 [@media(hover:hover)]:md:w-full [@media(hover:hover)]:md:translate-y-1 [@media(hover:hover)]:md:opacity-0 [@media(hover:hover)]:md:group-hover:translate-y-0 [@media(hover:hover)]:md:group-hover:opacity-100 [@media(hover:hover)]:md:group-focus-within:translate-y-0 [@media(hover:hover)]:md:group-focus-within:opacity-100"
          >
            <span aria-hidden className="[@media(hover:hover)]:md:hidden">+</span>
            <span aria-hidden className="hidden text-[0.6875rem] font-bold uppercase tracking-[0.18em] [@media(hover:hover)]:md:inline">Brzo dodaj +</span>
          </button>
        )}
      </div>

      <div className="flex flex-1 flex-col gap-1 pt-3">
        <h3 className="display line-clamp-2 text-[1.25rem] leading-[0.95] sm:text-[1.45rem]">
          {linkable ? <Link href={p.path} className="link-underline">{name}</Link> : name}
        </h3>
        <p className="text-[0.8125rem] leading-snug text-steel">{meta || (p.kind === "mystery" ? "Dres iznenađenja" : "")}{meta && ` · ${seasonShort(p.season)}`}</p>
        <div className="mt-auto flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5 pt-1">
          {p.price != null && p.status !== "draft" ? <span className="font-semibold tabular-nums">{rsd(p.price)}</span> : <span className="text-[0.8125rem] font-semibold text-steel">Na upit</span>}
          {buyable ? (
            <span className="text-xs font-medium tabular-nums text-silver">{sizeRange(p.sizes)}</span>
          ) : p.status === "coming_soon" && p.image ? (
            <span className="text-xs text-steel">Veličine na upit</span>
          ) : null}
        </div>
      </div>
    </article>
  );
}
