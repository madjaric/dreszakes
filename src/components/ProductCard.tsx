"use client";
import Link from "next/link";
import { useState } from "react";
import { useCart } from "@/lib/cart";
import { KIT_LABEL, VERSION_LABEL, rsd, seasonShort, statusLabel } from "@/lib/format";
import type { ProductCardData } from "@/lib/types";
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

export default function ProductCard({ p, priority, sizes, large }: { p: ProductCardData; priority?: boolean; sizes?: string; large?: boolean }) {
  const add = useCart((s) => s.add);
  const [picking, setPicking] = useState(false);
  const buyable = p.status === "active" && p.price != null && p.sizes.length > 0;
  const linkable = p.status !== "draft";
  const name = p.teamName ?? p.title;
  // Variant notes (long sleeve, no sponsor…) follow the "·" in imported titles.
  const note = p.title.includes(" · ") ? p.title.split(" · ").slice(1).join(" · ") : null;
  const meta = [p.kitType ? KIT_LABEL[p.kitType] : null, p.version ? VERSION_LABEL[p.version] : null, /Golmanski/.test(p.title) ? "golmanski" : null, note].filter(Boolean).join(" · ");

  const visual = (
    <div className={`relative ${large ? "aspect-square" : "aspect-square"} overflow-hidden`}>
      <JerseyVisual src={p.image} alt={p.title} label={p.image ? null : name} sub={p.image ? null : `Sezona ${seasonShort(p.season)}`} sizes={sizes} priority={priority} />
      {p.image && p.imageAlt && (
        <div className="absolute inset-0 opacity-0 transition-opacity duration-500 group-hover:opacity-100">
          <JerseyVisual src={p.imageAlt} alt="" sizes={sizes} />
        </div>
      )}
      <div className="absolute left-3 top-3 flex gap-1.5">
        {p.status !== "active" && <span className="chip">{statusLabel(p)}</span>}
      </div>
    </div>
  );

  return (
    <article className="group relative flex flex-col" onMouseLeave={() => setPicking(false)}>
      <div className="relative">
        {linkable ? <Link href={p.path} aria-label={p.title} className="block">{visual}</Link> : visual}

        {buyable && (
          <div className={`absolute inset-x-0 bottom-0 transition-[transform,opacity] duration-500 ease-[var(--ease-out-expo)] ${picking ? "translate-y-0 opacity-100" : "translate-y-2 opacity-0 group-hover:translate-y-0 group-hover:opacity-100 group-focus-within:translate-y-0 group-focus-within:opacity-100 max-md:translate-y-0 max-md:opacity-100"}`}>
            {picking ? (
              <div className="bg-ink/95 p-2.5 backdrop-blur-sm">
                <div className="eyebrow mb-2 flex justify-between"><span>Izaberi veličinu</span><button type="button" onClick={() => setPicking(false)} className="hover:text-chalk">Zatvori</button></div>
                <div className="grid grid-cols-6 gap-1">
                  {p.sizes.map((s) => (
                    <button key={s} type="button" onClick={() => { add(toCartItem(p, s)); setPicking(false); }} className="h-10 border border-line text-xs font-semibold transition-colors hover:border-lime hover:bg-lime hover:text-ink">
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <button type="button" onClick={() => setPicking(true)} className="flex h-11 w-full items-center justify-between bg-ink/90 px-3.5 text-[0.6875rem] font-bold uppercase tracking-[0.18em] backdrop-blur-sm transition-colors hover:bg-lime hover:text-ink max-md:absolute max-md:bottom-2 max-md:right-2 max-md:h-10 max-md:w-10 max-md:justify-center max-md:p-0" aria-label={`Brzo dodaj u korpu: ${p.title}`}>
                <span className="max-md:hidden">Brzo dodaj</span>
                <span aria-hidden className="text-base leading-none">+</span>
              </button>
            )}
          </div>
        )}
      </div>

      <div className="flex flex-1 flex-col pt-3.5">
        <div className="flex items-start justify-between gap-3">
          <h3 className="display text-[1.3rem] leading-none sm:text-[1.5rem]">
            {linkable ? <Link href={p.path} className="link-underline">{name}</Link> : name}
          </h3>
          {p.price != null && p.status !== "draft" ? (
            <span className="shrink-0 pt-0.5 text-sm font-semibold tabular-nums">{rsd(p.price)}</span>
          ) : p.status === "coming_soon" && p.image ? (
            <span className="shrink-0 pt-1 text-[0.6875rem] font-semibold uppercase tracking-[0.14em] text-steel">Na upit</span>
          ) : null}
        </div>
        <p className="mt-1.5 text-[0.8125rem] text-steel">{meta || (p.kind === "mystery" ? "Dres iznenađenja" : "")}{meta && ` · ${seasonShort(p.season)}`}</p>
        {buyable && (
          <p className="mt-1.5 text-[0.6875rem] uppercase tracking-[0.14em] text-steel/80">{p.sizes.join(" ")}</p>
        )}
      </div>
    </article>
  );
}
