import { NextResponse } from "next/server";
import { getCatalog } from "@/lib/catalog";
import { toCard } from "@/lib/types";

/** Product cards by slug (used by "recently viewed"). Drafts are never exposed. */
export async function GET(req: Request) {
  const slugs = (new URL(req.url).searchParams.get("slugs") ?? "").split(",").filter(Boolean).slice(0, 12);
  const c = await getCatalog();
  const out = slugs.map((s) => c.products.find((p) => p.slug === s && p.status !== "draft")).filter((p) => !!p).map((p) => toCard(p!));
  return NextResponse.json(out);
}
