"use client";
import { useEffect, useState } from "react";
import type { ProductCardData } from "@/lib/types";
import ProductCard from "../ProductCard";

export default function RecentlyViewed({ current }: { current: string }) {
  const [list, setList] = useState<ProductCardData[]>([]);
  useEffect(() => {
    let slugs: string[] = [];
    try { slugs = JSON.parse(localStorage.getItem("dzk-recent") ?? "[]"); } catch {}
    slugs = slugs.filter((s) => s !== current).slice(0, 4);
    if (!slugs.length) return;
    const ctrl = new AbortController();
    fetch(`/api/cards?slugs=${slugs.map(encodeURIComponent).join(",")}`, { signal: ctrl.signal })
      .then((r) => r.json())
      .then(setList)
      .catch(() => {});
    return () => ctrl.abort();
  }, [current]);
  if (!list.length) return null;
  return (
    <section className="border-t border-line py-16" aria-labelledby="h-recent">
      <div className="shell">
        <h2 id="h-recent" className="display display-md">Nedavno pogledano</h2>
        <div className="mt-8 grid grid-cols-2 gap-x-4 gap-y-10 md:gap-x-6 lg:grid-cols-4">
          {list.map((x) => <ProductCard key={x.slug} p={x} />)}
        </div>
      </div>
    </section>
  );
}
