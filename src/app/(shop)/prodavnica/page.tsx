import Link from "next/link";
import { openGraph } from "@/lib/og";
import type { Metadata } from "next";
import { getCatalog } from "@/lib/catalog";
import { SIZE_ORDER } from "@/lib/format";
import { fold } from "@/lib/search";
import { toCard, type CatalogProduct } from "@/lib/types";
import ProductCard from "@/components/ProductCard";
import { POPULAR_CLUBS } from "@/lib/club-seo";
import ShopFilters, { type FilterOptions } from "@/components/collection/ShopFilters";

const PER_PAGE = 24;
type SP = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

export async function generateMetadata({ searchParams }: { searchParams: Promise<SP> }): Promise<Metadata> {
  const sp = await searchParams;
  const filtered = Object.keys(sp).length > 0;
  return {
    title: "Fudbalski dresovi 2026/27 — klubovi i reprezentacije",
    description: "Svi fudbalski dresovi na jednom mestu: reprezentacije i klubovi, Fan i Player verzija, Mystery Dres. Filtriraj po timu, ligi, sezoni, veličini i ceni.",
    alternates: { canonical: "/prodavnica" },
    openGraph: openGraph("Fudbalski dresovi 2026/27 — klubovi i reprezentacije", "Svi fudbalski dresovi na jednom mestu: reprezentacije i klubovi, Fan i Player verzija, Mystery Dres. Filtriraj po timu, ligi, sezoni, veličini i ceni.", "/prodavnica"),
    // Filtered and paginated views are not separate landing pages.
    ...(filtered ? { robots: { index: false, follow: true } } : {}),
  };
}

export default async function ShopPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const c = await getCatalog();
  const f = {
    q: one(sp.q).slice(0, 60), liga: one(sp.liga), tim: one(sp.tim), konf: one(sp.konf), sezona: one(sp.sezona),
    tip: one(sp.tip), verzija: one(sp.verzija), vel: one(sp.vel), max: Number(one(sp.max)) || 0,
    vrsta: one(sp.vrsta), sort: one(sp.sort) || "novo", page: Math.max(1, Number(one(sp.strana)) || 1),
  };
  const all = c.products.filter((p) => p.status !== "draft");
  const words = fold(f.q).split(/\s+/).filter(Boolean);
  const pass = (p: CatalogProduct) => {
    if (words.length && !words.every((w) => fold(`${p.title} ${p.teamName ?? ""} ${p.leagueName ?? ""} ${p.conf ?? ""} ${p.version ?? ""}`).includes(w))) return false;
    if (f.liga && p.leagueSlug !== f.liga) return false;
    if (f.tim && p.teamSlug !== f.tim) return false;
    if (f.konf && p.conf !== f.konf) return false;
    if (f.sezona && p.season !== f.sezona) return false;
    if (f.tip && p.kitType !== f.tip) return false;
    if (f.verzija && p.version !== f.verzija) return false;
    if (f.vel && !p.sizes.includes(f.vel)) return false;
    if (f.max && (p.price == null || p.price > f.max)) return false;
    if (f.vrsta === "retro" && !p.retro) return false;
    if (f.vrsta === "mystery" && p.kind !== "mystery") return false;
    if (f.vrsta === "klubovi" && p.teamKind !== "club") return false;
    if (f.vrsta === "reprezentacije" && p.teamKind !== "national") return false;
    return true;
  };
  const list = all.filter(pass);
  // Default order follows the collections as arranged in the catalog (league, then club).
  const leagueRank = new Map(c.leagues.map((l, i) => [l.slug, i]));
  const teamRank = new Map(c.teams.map((t, i) => [t.slug, i]));
  const place = (p: CatalogProduct) => (leagueRank.get(p.leagueSlug ?? "") ?? 99) * 1000 + (teamRank.get(p.teamSlug ?? "") ?? 999);
  // Price sorts keep priced products together; products on request follow.
  const priced = (p: CatalogProduct) => (p.price != null && p.status === "active" ? 0 : 1);
  list.sort((a, b) => {
    if (f.sort === "cena-rast") return priced(a) - priced(b) || (a.price ?? 0) - (b.price ?? 0) || a.id - b.id;
    if (f.sort === "cena-opad") return priced(a) - priced(b) || (b.price ?? 0) - (a.price ?? 0) || a.id - b.id;
    // Newest: current season first, then photographed products, then insertion order.
    if (f.sort !== "izdvojeno" && a.season !== b.season) return b.season.localeCompare(a.season);
    if (f.sort !== "izdvojeno" && !!a.images.front !== !!b.images.front) return a.images.front ? -1 : 1;
    if (f.sort !== "izdvojeno" && place(a) !== place(b)) return place(a) - place(b);
    if (f.sort === "izdvojeno") return Number(b.featured) - Number(a.featured) || a.id - b.id;
    return b.createdAt.localeCompare(a.createdAt) || a.id - b.id;
  });
  const pages = Math.max(1, Math.ceil(list.length / PER_PAGE));
  const page = Math.min(f.page, pages);
  const slice = list.slice((page - 1) * PER_PAGE, page * PER_PAGE).map(toCard);

  const popular = POPULAR_CLUBS.map((slug) => c.teams.find((t) => t.slug === slug)).filter((t): t is NonNullable<typeof t> => !!t && all.some((p) => p.teamSlug === t.slug)).slice(0, 6);
  const kits = all.filter((p) => p.teamSlug);
  const kitPrices = kits.map((p) => p.price).filter((x): x is number => x != null);
  const priceList = all.map((p) => p.price).filter((x): x is number => x != null);
  const options: FilterOptions = {
    leagues: c.leagues.filter((l) => all.some((p) => p.leagueSlug === l.slug)).map((l) => ({ v: l.slug, l: l.name })),
    teams: c.teams.filter((t) => all.some((p) => p.teamSlug === t.slug) && (!f.liga || t.leagueSlug === f.liga)).map((t) => ({ v: t.slug, l: t.name })).sort((a, b) => a.l.localeCompare(b.l, "sr")),
    confs: [...new Set(all.map((p) => p.conf).filter(Boolean))].map((x) => ({ v: x as string, l: x as string })),
    seasons: [...new Set(all.map((p) => p.season))].map((x) => ({ v: x, l: x })),
    kits: (["home", "away", "third"] as const).filter((k) => all.some((p) => p.kitType === k)).map((k) => ({ v: k, l: k === "home" ? "Domaći" : k === "away" ? "Gostujući" : "Treći" })),
    versions: (["fan", "player"] as const).filter((k) => all.some((p) => p.version === k)).map((k) => ({ v: k, l: k === "fan" ? "Fan" : "Player" })),
    sizes: SIZE_ORDER.filter((x) => all.some((p) => p.sizes.includes(x))).map((x) => ({ v: x, l: x })),
    kinds: [
      ...(all.some((p) => p.teamKind === "national") ? [{ v: "reprezentacije", l: "Reprezentacije" }] : []),
      ...(all.some((p) => p.teamKind === "club") ? [{ v: "klubovi", l: "Klubovi" }] : []),
      ...(all.some((p) => p.retro) ? [{ v: "retro", l: "Retro" }] : []),
      ...(all.some((p) => p.kind === "mystery") ? [{ v: "mystery", l: "Mystery" }] : []),
    ],
    prices: [...new Set(priceList)].sort((a, b) => a - b).map((x) => ({ v: String(x), l: `do ${x.toLocaleString("sr-RS")} RSD` })),
  };

  const href = (n: number) => {
    const q = new URLSearchParams();
    for (const [k, v] of Object.entries(sp)) if (k !== "strana" && one(v)) q.set(k, one(v));
    if (n > 1) q.set("strana", String(n));
    const s = q.toString();
    return `/prodavnica${s ? `?${s}` : ""}`;
  };

  return (
    <div className="shell pb-24 pt-[calc(var(--header-h)+32px)]">
      <p className="eyebrow">Prodavnica</p>
      <h1 className="display display-lg mt-3">{f.q ? <>Rezultati: <span className="text-lime">{f.q}</span></> : "Fudbalski dresovi"}</h1>
      {!Object.keys(sp).length && (
        <p className="mt-4 max-w-[70ch] text-silver">
          {kits.length} modela dresova klubova i reprezentacija{kitPrices.length ? `, od ${Math.min(...kitPrices).toLocaleString("sr-RS")} RSD` : ""}, u Fan i Player verziji. Najtraženiji:{" "}
          {popular.map((t, i) => (
            <span key={t.path}>{i > 0 && ", "}<Link href={t.path} className="link-underline text-chalk">{t.name} dres</Link></span>
          ))}.
        </p>
      )}
      <ShopFilters options={options} total={list.length} />

      {slice.length ? (
        <div className="mt-8 grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-3 md:gap-x-6 xl:grid-cols-4">
          {slice.map((p, i) => <ProductCard key={p.slug} p={p} priority={i < 4} sizes="(max-width: 768px) 50vw, (max-width: 1280px) 33vw, 25vw" />)}
        </div>
      ) : (
        <div className="mt-16 border border-line bg-coal p-10 text-center">
          <p className="display display-sm">Nema dresova za ove filtere</p>
          <p className="mt-2 text-silver">Ukloni neki filter ili pogledaj celu kolekciju.</p>
          <Link href="/prodavnica" className="btn btn-ghost mt-6">Poništi filtere</Link>
        </div>
      )}

      {pages > 1 && (
        <nav aria-label="Stranice" className="mt-14 flex items-center justify-between border-t border-line pt-6">
          {page > 1 ? <Link href={href(page - 1)} className="btn btn-ghost btn-sm" rel="prev">← Prethodna</Link> : <span />}
          <span className="eyebrow">Strana {page} / {pages}</span>
          {page < pages ? <Link href={href(page + 1)} className="btn btn-ghost btn-sm" rel="next">Sledeća →</Link> : <span />}
        </nav>
      )}
    </div>
  );
}
