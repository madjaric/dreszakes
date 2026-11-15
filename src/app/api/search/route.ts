import { NextResponse } from "next/server";
import { getCatalog } from "@/lib/catalog";
import { searchCatalog } from "@/lib/search";

export async function GET(req: Request) {
  const q = new URL(req.url).searchParams.get("q")?.slice(0, 60) ?? "";
  const c = await getCatalog();
  return NextResponse.json(searchCatalog(c, q), { headers: { "Cache-Control": "public, s-maxage=300, stale-while-revalidate=3600" } });
}
