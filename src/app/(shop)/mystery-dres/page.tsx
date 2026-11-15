import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getCatalog } from "@/lib/catalog";
import ProductPage, { productMetadata } from "@/components/product/ProductPage";
import MysteryBox from "@/components/home/MysteryBox";

async function resolve() {
  const c = await getCatalog();
  return c.products.find((p) => p.kind === "mystery" && p.status !== "draft") ?? null;
}

export async function generateMetadata(): Promise<Metadata> {
  const p = await resolve();
  return p ? productMetadata(p) : {};
}

export default async function MysteryPage() {
  const p = await resolve();
  if (!p) notFound();
  return (
    <>
      <ProductPage p={p} />
      <section className="border-t border-line bg-coal py-16 md:py-24" aria-labelledby="h-how">
        <div className="shell grid items-center gap-10 lg:grid-cols-2">
          <MysteryBox />
          <div>
            <p className="eyebrow eyebrow-lime">Kako funkcioniše</p>
            <h2 id="h-how" className="display display-md mt-3">Biraš veličinu. Dres je iznenađenje.</h2>
            <ol className="mt-8 divide-y divide-line border-y border-line text-[0.9375rem] text-silver">
              <li className="flex gap-5 py-4"><span className="display text-xl text-lime">01</span>Izaberi veličinu i dodaj Mystery Dres u korpu.</li>
              <li className="flex gap-5 py-4"><span className="display text-xl text-lime">02</span>Potvrdi porudžbinu putem WhatsApp-a.</li>
              <li className="flex gap-5 py-4"><span className="display text-xl text-lime">03</span>Stiže ti jedan nasumično izabran dres iz naše kolekcije. Tim ne možeš da biraš unapred.</li>
            </ol>
          </div>
        </div>
      </section>
    </>
  );
}
