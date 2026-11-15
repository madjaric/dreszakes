"use client";
import { useMemo, useRef, useState } from "react";
import type { ProductCardData } from "@/lib/types";
import ProductCard from "../ProductCard";

const TABS = [
  { id: "all", label: "Novo" },
  { id: "home", label: "Domaći" },
  { id: "away", label: "Gostujući" },
  { id: "third", label: "Treći" },
  { id: "player", label: "Player" },
  { id: "fan", label: "Fan" },
] as const;
type TabId = (typeof TABS)[number]["id"];

const match = (p: ProductCardData, t: TabId) =>
  t === "all" ? true : t === "player" || t === "fan" ? p.version === t : p.kitType === t;

/** Horizontal, swipeable campaign rail. Tabs only appear for groups that actually have products. */
export default function ProductRail({ products }: { products: ProductCardData[] }) {
  const [tab, setTab] = useState<TabId>("all");
  const scroller = useRef<HTMLDivElement>(null);
  const tabs = useMemo(() => TABS.filter((t) => products.some((p) => match(p, t.id))), [products]);
  const list = useMemo(() => {
    const f = products.filter((p) => match(p, tab));
    // "Novo" shows one kit per team so the rail reads as a collection, not a variant list.
    if (tab !== "all") return f.slice(0, 16);
    const seen = new Set<string>();
    return f.filter((p) => (p.teamSlug && !seen.has(p.teamSlug) ? (seen.add(p.teamSlug), true) : !p.teamSlug)).slice(0, 16);
  }, [products, tab]);

  const nudge = (dir: 1 | -1) => scroller.current?.scrollBy({ left: dir * scroller.current.clientWidth * 0.8, behavior: "smooth" });

  return (
    <div>
      <div className="shell flex items-center justify-between gap-6">
        <div role="tablist" aria-label="Filter nove sezone" className="no-scrollbar -mx-1 flex gap-1 overflow-x-auto px-1">
          {tabs.map((t) => (
            <button
              key={t.id} role="tab" type="button" aria-selected={tab === t.id}
              onClick={() => { setTab(t.id); scroller.current?.scrollTo({ left: 0, behavior: "smooth" }); }}
              className={`h-10 shrink-0 border px-4 text-[0.6875rem] font-bold uppercase tracking-[0.18em] transition-colors ${tab === t.id ? "border-chalk bg-chalk text-ink" : "border-line text-silver hover:border-silver hover:text-chalk"}`}
            >
              {t.label}
            </button>
          ))}
        </div>
        <div className="hidden gap-2 md:flex">
          <button type="button" onClick={() => nudge(-1)} className="btn btn-dark btn-sm w-10 !px-0" aria-label="Pomeri ulevo">←</button>
          <button type="button" onClick={() => nudge(1)} className="btn btn-dark btn-sm w-10 !px-0" aria-label="Pomeri udesno">→</button>
        </div>
      </div>
      <div ref={scroller} className="no-scrollbar mt-8 flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-px-[var(--gutter)] px-[var(--gutter)] pb-2 md:gap-6">
        {list.map((p, i) => (
          <div key={p.slug} className={`shrink-0 snap-start ${i % 3 === 0 ? "w-[78vw] sm:w-[44vw] lg:w-[30vw] xl:w-[26vw]" : "w-[64vw] sm:w-[36vw] lg:w-[24vw] xl:w-[20vw]"}`}>
            <ProductCard p={p} sizes="(max-width: 640px) 78vw, (max-width: 1024px) 44vw, 30vw" />
          </div>
        ))}
      </div>
    </div>
  );
}
