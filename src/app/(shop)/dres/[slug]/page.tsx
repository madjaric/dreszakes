import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getCatalog } from "@/lib/catalog";
import ProductPage, { productMetadata } from "@/components/product/ProductPage";

type Props = { params: Promise<{ slug: string }> };

// Club (and any non-World-Cup) products. Drafts have no public page.
async function resolve(slug: string) {
  const c = await getCatalog();
  return c.products.find((p) => p.slug === slug && p.kind === "jersey" && p.teamKind !== "national" && p.status !== "draft") ?? null;
}

export async function generateStaticParams() {
  const c = await getCatalog();
  return c.products.filter((p) => p.kind === "jersey" && p.teamKind !== "national" && p.status !== "draft").map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = await resolve((await params).slug);
  return p ? productMetadata(p) : {};
}

export default async function Page({ params }: Props) {
  const p = await resolve((await params).slug);
  if (!p) notFound();
  return <ProductPage p={p} />;
}
