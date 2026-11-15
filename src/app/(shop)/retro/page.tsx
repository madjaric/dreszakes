import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getCatalog } from "@/lib/catalog";
import { toCard } from "@/lib/types";
import ProductCard from "@/components/ProductCard";

export const metadata: Metadata = { title: "Retro fudbalski dresovi", description: "Retro kolekcija fudbalskih dresova.", alternates: { canonical: "/retro" } };

// A different world from the rest of the store: warm paper, serif headlines. Exists only when retro products do.
export default async function RetroPage() {
  const c = await getCatalog();
  const list = c.products.filter((p) => p.retro && p.status !== "draft");
  if (!list.length) notFound();
  return (
    <div className="bg-paper pb-24 pt-[calc(var(--header-h)+48px)] text-sepia">
      <div className="shell">
        <p className="text-[0.6875rem] font-semibold uppercase tracking-[0.22em] text-rust">Retro kolekcija</p>
        <h1 className="mt-3 font-serif text-[clamp(3.4rem,11vw,10rem)] italic leading-[0.88]">Dresovi koji pamte.</h1>
        <div className="mt-14 grid grid-cols-2 gap-x-5 gap-y-12 lg:grid-cols-4 [&_h3]:text-sepia [&_p]:text-sepia/70">
          {list.map((p) => <ProductCard key={p.slug} p={toCard(p)} />)}
        </div>
      </div>
    </div>
  );
}
