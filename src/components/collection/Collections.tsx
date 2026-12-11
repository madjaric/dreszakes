import Image from "next/image";
import Link from "next/link";
import LeagueMark from "./LeagueMark";
import cutouts from "@/data/cutouts.json";
import type { Catalog } from "@/lib/catalog";
import { teamCards } from "@/lib/catalog";
import { KIT_LABEL, STATUS_LABEL, rsd, seasonShort, sizeRange } from "@/lib/format";

const teamStatus = (status: "active" | "coming_soon" | "draft", hasPhoto: boolean) => (status === "coming_soon" && hasPhoto ? "Cena na upit" : STATUS_LABEL[status]);
import { abs, leaguePath } from "@/lib/paths";
import { toCard, type CatalogLeague, type CatalogTeam } from "@/lib/types";
import JerseyVisual from "../JerseyVisual";
import ProductCard from "../ProductCard";

/**
 * Editorial identity per collection. Each league page gets its own accent, backdrop
 * geometry and headline alignment so the pages feel like separate campaigns —
 * without using any league or club marks.
 */
type Theme = { accent: string; align: "left" | "center" | "right"; pattern: string; word: string };
export const LEAGUE_THEMES: Record<string, Theme> = {
  worldcup: { accent: "#c6ff3d", align: "left", word: "2026", pattern: "repeating-linear-gradient(90deg, transparent 0 11.9%, rgba(255,255,255,0.045) 11.9% 12%)" },
  premier: { accent: "#d9c7ff", align: "left", word: "ENG", pattern: "repeating-linear-gradient(115deg, transparent 0 64px, rgba(255,255,255,0.04) 64px 65px)" },
  laliga: { accent: "#ff9b6b", align: "right", word: "ESP", pattern: "radial-gradient(circle at 78% 30%, rgba(255,155,107,0.16), transparent 46%)" },
  seriea: { accent: "#8fd8ff", align: "center", word: "ITA", pattern: "repeating-linear-gradient(90deg, transparent 0 19.9%, rgba(255,255,255,0.05) 19.9% 20%)" },
  ligue1: { accent: "#ffe58a", align: "left", word: "FRA", pattern: "repeating-linear-gradient(0deg, transparent 0 72px, rgba(255,255,255,0.04) 72px 73px)" },
  bundesliga: { accent: "#ff6b52", align: "right", word: "GER", pattern: "repeating-linear-gradient(135deg, transparent 0 38px, rgba(255,107,82,0.07) 38px 40px)" },
  england: { accent: "#f3f1e7", align: "center", word: "ENG", pattern: "repeating-linear-gradient(90deg, transparent 0 7.9%, rgba(255,255,255,0.035) 7.9% 8%)" },
  scotland: { accent: "#9db8ff", align: "left", word: "SCO", pattern: "repeating-linear-gradient(45deg, transparent 0 46px, rgba(157,184,255,0.06) 46px 47px), repeating-linear-gradient(-45deg, transparent 0 46px, rgba(157,184,255,0.06) 46px 47px)" },
  brazil: { accent: "#ffd84d", align: "center", word: "BRA", pattern: "radial-gradient(circle at 50% 120%, rgba(255,216,77,0.14), transparent 55%)" },
  world: { accent: "#c6ff3d", align: "right", word: "FC", pattern: "radial-gradient(circle at 20% 70%, rgba(198,255,61,0.10), transparent 42%)" },
  default: { accent: "#c6ff3d", align: "left", word: "26/27", pattern: "none" },
};
export const themeOf = (key: string) => LEAGUE_THEMES[key] ?? LEAGUE_THEMES.default;

type Product = Catalog["products"][number];
export type HeroShot = { src: string; w: number; h: number; alt: string };
const CUTOUTS = cutouts as Record<string, { src: string; w: number; h: number }>;

/**
 * Up to `n` jersey shots for a collection hero: buyable home Fan kits first, one per `key` (team or kit).
 * Uses the background-free versions from scripts/build-cutouts.mjs, so the studio backdrop never
 * clashes with the dark page; products without a cut-out are skipped.
 */
export function heroShots(products: Product[], key: (p: Product) => string, n = 3): HeroShot[] {
  const score = (p: Product) => (p.status === "active" ? 0 : 2) + (p.kitType === "home" ? 0 : 1) + (p.version === "fan" ? 0 : 0.5);
  const seen = new Set<string>();
  const out: HeroShot[] = [];
  for (const p of products.filter((x) => x.status !== "draft" && CUTOUTS[x.slug]).sort((a, b) => score(a) - score(b))) {
    const k = key(p);
    if (seen.has(k)) continue;
    seen.add(k);
    out.push({ ...CUTOUTS[p.slug], alt: p.title });
    if (out.length === n) break;
  }
  return out;
}

/** Lowest real Fan / Player price among the collection's published products. */
export function versionPrices(products: Product[]) {
  const min = (v: string) => {
    const ps = products.filter((p) => p.status !== "draft" && p.version === v && p.price != null).map((p) => p.price!);
    return ps.length ? Math.min(...ps) : null;
  };
  return { fan: min("fan"), player: min("player") };
}

const TRUST = [
  { k: "wa", t: "Poručivanje preko WhatsApp-a" },
  { k: "truck", t: "Dostava širom Srbije, 10–14 radnih dana" },
  { k: "gift", t: "4+ dresa = Mystery dres na poklon" },
] as const;

function TrustIcon({ k }: { k: (typeof TRUST)[number]["k"] }) {
  const p = { fill: "none", stroke: "currentColor", strokeWidth: 1.6, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  return (
    <svg viewBox="0 0 24 24" className="h-[18px] w-[18px] shrink-0 text-[var(--accent)]" aria-hidden focusable="false">
      {k === "wa" && <path {...p} d="M20 12a8 8 0 0 1-11.8 7L4 20l1.1-4A8 8 0 1 1 20 12zM9 9.5c.3 2.2 2.3 4.4 5.5 5.5l1-1.4-1.8-.9-.8.8a5 5 0 0 1-2.4-2.4l.8-.8-.9-1.8z" />}
      {k === "truck" && <path {...p} d="M3 6h11v10H3zM14 9h4l3 3v4h-7M7.5 19a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3zM17.5 19a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3z" />}
      {k === "gift" && <path {...p} d="M4 11h16v9H4zM3 7h18v4H3zM12 7v13M12 7S10.5 3 8 4s.5 3 4 3zm0 0s1.5-4 4-3-.5 3-4 3z" />}
    </svg>
  );
}

/**
 * Collection hero: compact and product-first. Real jersey photos on the right; real prices and the
 * shop's actual ordering terms on the left, so the first screen sells instead of decorating.
 */
export function CollectionHero({ eyebrow, title, kicker, lead, theme, crumbs, stats, mark, shots = [], prices, waHref, cta = { href: "#kolekcija", label: "Pogledaj dresove" } }: {
  eyebrow: string; title: string; kicker?: string; lead?: string | null; theme: Theme; crumbs: { name: string; href: string }[]; stats?: { k: string; v: string }[];
  mark?: string | null; shots?: HeroShot[]; prices?: { fan: number | null; player: number | null }; waHref?: string | null; cta?: { href: string; label: string };
}) {
  // The best shot stands in the middle, the others flank it slightly smaller and further back.
  const [main, ...rest] = shots.slice(0, 3);
  const row = main ? [rest[0], main, rest[1]].filter(Boolean) : [];
  const tile = "border border-line bg-white/[0.03] px-3.5 py-2.5 sm:px-4";
  return (
    <header className="relative overflow-hidden border-b border-line pt-[var(--header-h)]" style={{ "--accent": theme.accent } as React.CSSProperties}>
      <div className="pointer-events-none absolute inset-0 opacity-70" style={{ backgroundImage: theme.pattern }} aria-hidden />
      <div className="pointer-events-none absolute -right-[10%] top-[8%] h-[75%] w-[60%] rounded-full opacity-[0.12] blur-[100px]" style={{ background: theme.accent }} aria-hidden />
      <div className="shell relative grid items-center gap-x-12 gap-y-8 pb-10 pt-6 md:pb-14 md:pt-8 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)]">
        <div className="min-w-0">
          <nav aria-label="Putanja" className="eyebrow -my-3 flex flex-wrap items-center gap-x-2">
            {crumbs.map((c, i) => (
              <span key={c.href} className="flex items-center gap-2">
                {i > 0 && <span aria-hidden>/</span>}
                {i < crumbs.length - 1 ? <Link href={c.href} className="link-underline inline-block py-3.5 hover:text-chalk">{c.name}</Link> : <span className="text-chalk" aria-current="page">{c.name}</span>}
              </span>
            ))}
          </nav>
          <p className="eyebrow mt-6 flex items-center gap-3 md:mt-8" style={{ color: theme.accent }}>
            {mark && <LeagueMark theme={mark} className="h-4 w-6" />}
            {eyebrow}
          </p>
          <h1 className="display mt-3 text-[clamp(2.9rem,7.4vw,6.4rem)] leading-[0.88]">
            {title}
            {/* Smaller second line keeps the name as the visual, while the heading reads "<Klub> dresovi 2026/27". */}
            {kicker && <span className="mt-3 block font-sans text-[clamp(1rem,2vw,1.3rem)] font-semibold leading-snug normal-case tracking-normal text-silver"> {kicker}</span>}
          </h1>
          {lead && <p className="mt-5 max-w-[52ch] text-[0.975rem] leading-relaxed text-silver md:text-[1.0625rem]">{lead}</p>}

          {(prices?.fan != null || prices?.player != null || (stats?.length ?? 0) > 0) && (
            <dl className="mt-7 grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
              {prices?.fan != null && (
                <div className={tile}>
                  <dt className="eyebrow">Fan<span className="hidden min-[400px]:inline"> verzija</span></dt>
                  <dd className="mt-0.5 whitespace-nowrap text-base font-bold tabular-nums sm:text-lg text-chalk">od {rsd(prices.fan)}</dd>
                </div>
              )}
              {prices?.player != null && (
                <div className={tile}>
                  <dt className="eyebrow">Player<span className="hidden min-[400px]:inline"> verzija</span></dt>
                  <dd className="mt-0.5 whitespace-nowrap text-base font-bold tabular-nums sm:text-lg text-chalk">od {rsd(prices.player)}</dd>
                </div>
              )}
              {stats?.map((s) => (
                <div key={s.k} className={tile}>
                  <dt className="eyebrow">{s.k}</dt>
                  <dd className="mt-0.5 whitespace-nowrap text-base font-bold tabular-nums sm:text-lg" style={{ color: theme.accent }}>{s.v}</dd>
                </div>
              ))}
            </dl>
          )}

          <div className="mt-7 flex flex-col gap-2 min-[400px]:flex-row sm:gap-3">
            <a href={cta.href} className="btn btn-lime !px-4 min-[400px]:flex-1 sm:flex-none sm:!px-7">{cta.label} <span aria-hidden>↓</span></a>
            {waHref && <a href={waHref} target="_blank" rel="noopener noreferrer" className="btn btn-ghost shrink-0 !px-4 sm:!px-7"><span className="sm:hidden">WhatsApp</span><span className="hidden sm:inline">Pitaj na WhatsApp-u</span></a>}
          </div>

          <ul className="mt-7 flex flex-col gap-x-7 gap-y-2.5 text-sm text-silver sm:flex-row sm:flex-wrap">
            {TRUST.map((x) => (
              <li key={x.k} className="flex items-center gap-2.5"><TrustIcon k={x.k} />{x.t}</li>
            ))}
          </ul>
        </div>

        {row.length > 0 && (
          <div className="relative hidden aspect-[16/10] max-h-[560px] w-full items-end justify-center lg:flex" aria-hidden>
            {/* Spotlight behind and a soft floor shadow under the mannequins. */}
            <div className="pointer-events-none absolute left-1/2 top-[6%] h-[80%] w-[70%] -translate-x-1/2 rounded-full opacity-[0.16] blur-[70px]" style={{ background: theme.accent }} />
            <div className="pointer-events-none absolute bottom-[1%] left-1/2 h-[7%] w-[86%] -translate-x-1/2 rounded-[50%] bg-black/70 blur-xl" />
            {row.map((s, i) => {
              const isMain = s === main;
              // Side shots tuck in behind the main one, so three mannequins fit the column width.
              const tuck = isMain ? "z-20" : i === 0 ? "z-10 -mr-[11%]" : "z-10 -ml-[11%]";
              return (
                <div key={s.src} className={`relative flex items-end ${tuck}`} style={{ height: isMain ? "100%" : "78%" }}>
                  <Image src={s.src} alt="" width={s.w} height={s.h} sizes="(max-width: 1680px) 28vw, 460px" className={`h-full w-auto max-w-none object-contain drop-shadow-[0_24px_30px_rgba(0,0,0,0.55)] ${isMain ? "" : "brightness-[0.82]"}`} />
                </div>
              );
            })}
          </div>
        )}
      </div>
    </header>
  );
}

/** Grid of teams in a league. Each tile shows its real cover photo, or the neutral jersey. */
export function TeamGrid({ c, league, accent }: { c: Catalog; league: CatalogLeague; accent: string }) {
  // Clubs with real products lead; clubs still waiting for data follow.
  const cards = teamCards(c, league.slug).sort((a, b) => Number(a.status === "draft") - Number(b.status === "draft"));
  return (
    <ul className="grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-3 md:gap-x-6 xl:grid-cols-4">
      {cards.map(({ team, cover, fromPrice, status, count }, i) => (
        <li key={team.slug} data-reveal style={{ "--d": `${(i % 4) * 60}ms` } as React.CSSProperties}>
          <Link href={team.path} className="group block">
            <div className="relative aspect-square overflow-hidden">
              <JerseyVisual src={cover?.images.front} alt={`${team.name} dres ${cover?.season ?? ""}`} label={cover?.images.front ? null : team.name} sub={cover?.images.front ? null : `Sezona ${seasonShort(cover?.season ?? "2026/27")}`} sizes="(max-width: 768px) 50vw, 25vw" priority={i < 4} />
              {status !== "active" && <span className="chip absolute left-3 top-3">{teamStatus(status, !!cover?.images.front)}</span>}
            </div>
            <div className="flex items-start justify-between gap-3 pt-3.5">
              <h2 className="display text-[1.4rem] leading-none sm:text-[1.6rem]"><span className="link-underline">{team.flag ? `${team.flag} ` : ""}{team.name}</span></h2>
              {fromPrice != null && <span className="shrink-0 pt-0.5 text-sm tabular-nums text-silver">od {rsd(fromPrice)}</span>}
            </div>
            {status === "active" ? (
              <p className="mt-1.5 text-[0.8125rem]" style={{ color: accent }}>Pogledaj dresove</p>
            ) : (
              <p className="mt-1.5 text-[0.8125rem] text-steel">{count > 0 ? `${count} ${count === 1 ? "dres" : "dresova"}` : `Kolekcija ${seasonShort(cover?.season ?? "2026/27")}`} · {teamStatus(status, !!cover?.images.front).toLowerCase()}</p>
            )}
          </Link>
        </li>
      ))}
    </ul>
  );
}

/** A team's full collection: every kit and version, purchasable ones first-class, the rest clearly marked. */
export function TeamCollection({ c, team }: { c: Catalog; team: CatalogTeam }) {
  const all = c.products.filter((p) => p.teamSlug === team.slug);
  // Draft placeholders are shown only for teams that have nothing real yet.
  const live = all.filter((p) => p.status !== "draft");
  const own = live.length ? live : all;
  const kits = (["home", "away", "third"] as const).map((k) => ({ k, items: own.filter((p) => p.kitType === k) })).filter((g) => g.items.length);
  const other = own.filter((p) => !p.kitType);
  return (
    <div className="space-y-16">
      {kits.map(({ k, items }) => (
        <section key={k} aria-labelledby={`kit-${k}`}>
          <div className="mb-6 flex items-baseline justify-between border-b border-line pb-4">
            <h2 id={`kit-${k}`} className="display display-md">{KIT_LABEL[k]} dres</h2>
            <span className="eyebrow">{items[0].season}</span>
          </div>
          <div className="grid grid-cols-2 gap-x-4 gap-y-10 md:gap-x-6 lg:grid-cols-4">
            {items.map((p) => <ProductCard key={p.slug} p={toCard(p)} sizes="(max-width: 1024px) 50vw, 25vw" />)}
          </div>
        </section>
      ))}
      {other.length > 0 && (
        <div className="grid grid-cols-2 gap-x-4 gap-y-10 md:gap-x-6 lg:grid-cols-4">
          {other.map((p) => <ProductCard key={p.slug} p={toCard(p)} />)}
        </div>
      )}
    </div>
  );
}

export function collectionLd(name: string, description: string, path: string, crumbs: { name: string; href: string }[], items: { name: string; path: string; updatedAt?: string | Date | null }[]) {
  // Freshness: the newest product change in this collection (real data, not the build time).
  const times = items.map((x) => (x.updatedAt ? new Date(x.updatedAt).getTime() : 0)).filter((t) => t > 0);
  const dateModified = times.length ? new Date(Math.max(...times)).toISOString() : undefined;
  return {
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "CollectionPage", name, description, url: abs(path), inLanguage: "sr-RS", isPartOf: { "@id": abs("/#website") }, ...(dateModified ? { dateModified } : {}) },
      { "@type": "BreadcrumbList", itemListElement: crumbs.map((x, i) => ({ "@type": "ListItem", position: i + 1, name: x.name, item: abs(x.href) })) },
      ...(items.length ? [{ "@type": "ItemList", itemListElement: items.slice(0, 60).map((x, i) => ({ "@type": "ListItem", position: i + 1, name: x.name, url: abs(x.path) })) }] : []),
    ],
  };
}

export { leaguePath };

/** Factual summary of a club's collection, built only from catalog data (kits, versions, prices, sizes). */
export function clubSummary(c: Catalog, team: CatalogTeam) {
  const live = c.products.filter((p) => p.teamSlug === team.slug && p.status !== "draft");
  if (!live.length) return null;
  const kits = (["home", "away", "third"] as const).filter((k) => live.some((p) => p.kitType === k)).map((k) => KIT_LABEL[k].toLowerCase());
  const gk = live.some((p) => /Golmanski/.test(p.title));
  const versions = (["fan", "player"] as const).filter((v) => live.some((p) => p.version === v));
  const price = (v: "fan" | "player") => { const ps = live.filter((p) => p.version === v && p.price != null).map((p) => p.price!); return ps.length ? Math.min(...ps) : null; };
  const vText = versions.map((v) => `${v === "fan" ? "Fan" : "Player"}${price(v) != null ? ` (${rsd(price(v)!)})` : ""}`).join(" i ");
  const sized = live.filter((p) => p.status === "active" && p.sizes.length);
  const list = (xs: string[]) => (xs.length > 1 ? `${xs.slice(0, -1).join(", ")} i ${xs[xs.length - 1]}` : xs[0]);
  const parts = [
    `U ponudi ${live.length === 1 ? "je" : "su"} ${live.length} ${live.length === 1 ? "model" : "modela"} ${team.name} dresa za sezonu 2026/27: ${list(kits)} dres${gk ? ", uključujući golmanski" : ""}${vText ? `, u ${vText} verziji` : ""}.`,
    sized.length === live.length
      ? "Dostupne veličine su navedene na stranici svakog dresa."
      : sized.length
        ? `Za ${sized.length} ${sized.length === 1 ? "model" : "modela"} veličine su navedene na stranici dresa, a za ostale ih potvrđujemo na upit.`
        : "Veličine potvrđujemo na upit pre porudžbine.",
    "Porudžbina se šalje i potvrđuje preko WhatsApp-a, a dostava širom Srbije traje 10–14 radnih dana.",
  ];
  return parts.join(" ");
}

/** "Ostali klubovi" links inside the same collection: internal links between sibling club pages. */
export function SiblingClubs({ c, team, leagueName }: { c: Catalog; team: CatalogTeam; leagueName: string }) {
  const others = c.teams.filter((t) => t.kind === "club" && t.leagueSlug === team.leagueSlug && t.slug !== team.slug && c.products.some((p) => p.teamSlug === t.slug && p.status !== "draft"));
  if (!others.length) return null;
  return (
    <nav aria-labelledby="h-siblings" className="mt-20 border-t border-line pt-10">
      <h2 id="h-siblings" className="display display-md">Ostali klubovi — {leagueName}</h2>
      <ul className="mt-5 flex flex-wrap gap-x-6 gap-y-1">
        {others.map((t) => (
          <li key={t.slug}><Link href={t.path} className="link-underline inline-block py-2.5 text-silver hover:text-chalk">{t.name} dres</Link></li>
        ))}
      </ul>
    </nav>
  );
}

/**
 * "Kupovina" block under a club's collection: every live model with its real price and sizes, plus
 * questions people search for (price, sizes, Fan vs Player, ordering). Facts come only from the catalog
 * and site settings. Returns the visible FAQ so the page can emit matching FAQPage JSON-LD.
 */
export function clubFaq(c: Catalog, team: CatalogTeam, forms?: { gen: string; poss: string }, label = "2026/27") {
  const live = c.products.filter((p) => p.teamSlug === team.slug && p.status !== "draft");
  if (!live.length) return [];
  const min = (v: string) => { const ps = live.filter((p) => p.version === v && p.price != null).map((p) => p.price!); return ps.length ? Math.min(...ps) : null; };
  const fan = min("fan"), player = min("player");
  const uniform = (["fan", "player"] as const).every((v) => new Set(live.filter((p) => p.version === v && p.price != null).map((p) => p.price)).size <= 1);
  const sizesOf = (v: string) => { const s = live.filter((p) => p.version === v).flatMap((p) => p.sizes); return s.length ? sizeRange(s) : null; };
  const fanS = sizesOf("fan"), playerS = sizesOf("player");
  const priceQ = forms ? `dres ${forms.gen}` : `${team.name} dres`;
  const poss = forms ? `${forms.poss} dres` : `${team.name} dres`;
  const long = live.some((p) => /dugi rukav/i.test(p.title));
  const gk = live.some((p) => /golmanski/i.test(p.title));
  const faq: { q: string; a: string }[] = [];
  if (fan != null || player != null)
    faq.push({ q: `Koliko košta ${priceQ}?`, a: `${team.name} dres ${label} košta ${uniform ? "" : "od "}${[fan != null && `${rsd(fan)} u Fan verziji`, player != null && `${rsd(player)} u Player verziji`].filter(Boolean).join(", a ")}.${uniform ? ` Cena je ista za sve veličine${long ? ", i za kratke i za duge rukave" : ""}.` : ""}` });
  if (fanS || playerS)
    faq.push({ q: `Koje veličine ima ${poss}?`, a: [fanS && `Fan verzija: ${fanS}.`, playerS && `Player verzija: ${playerS}.`, "Player verzija ima uži, atletski kroj. Za preporuku veličine piši nam na WhatsApp."].filter(Boolean).join(" ") });
  faq.push({ q: "Koja je razlika između Fan i Player verzije?", a: "Fan verzija ima regularni kroj i standardni sportski materijal, za navijanje i svakodnevno nošenje. Player verzija ima uži, atletski kroj, lagani premium materijal i oštrije, slojevite detalje grba." });
  if (long || gk)
    faq.push({ q: `Da li postoji ${team.name} dres sa dugim rukavima${gk ? " ili golmanski dres" : ""}?`, a: [long && `Da, deo modela postoji i sa dugim rukavima.`, gk && `U ponudi je i golmanski dres.`, "Svi modeli su navedeni u tabeli iznad."].filter(Boolean).join(" ") });
  faq.push({ q: `Kako da poručim ${team.name} dres?`, a: `Izaberi model i veličinu, dodaj dres u korpu i pošalji porudžbinu preko WhatsApp-a, gde je potvrđujemo. ${c.settings.deliveryText} širom Srbije${c.settings.freeShipping ? ", besplatno" : ""}.` });
  return faq;
}

export function ClubGuide({ c, team, faq, label = "2026/27" }: { c: Catalog; team: CatalogTeam; faq: { q: string; a: string }[]; label?: string }) {
  const live = c.products.filter((p) => p.teamSlug === team.slug && p.status !== "draft");
  if (!live.length) return null;
  const order = { home: 0, away: 1, third: 2 } as const;
  const rows = [...live].sort((a, b) => (order[a.kitType as keyof typeof order] ?? 3) - (order[b.kitType as keyof typeof order] ?? 3) || (a.version === b.version ? 0 : a.version === "fan" ? -1 : 1));
  return (
    <section aria-labelledby="h-kupovina" className="mt-20 border-t border-line pt-10">
      <h2 id="h-kupovina" className="display display-md">{team.name} dres {label}: modeli i cene</h2>
      <div className="mt-6">
        <table className="w-full text-left text-[0.9375rem]">
          <thead className="eyebrow border-b border-line">
            <tr><th className="py-3 pr-4 font-normal">Model</th><th className="hidden py-3 pr-4 font-normal sm:table-cell">Verzija</th><th className="hidden py-3 pr-4 font-normal sm:table-cell">Veličine</th><th className="py-3 font-normal text-right">Cena</th></tr>
          </thead>
          <tbody className="divide-y divide-line text-silver">
            {rows.map((p) => (
              <tr key={p.slug}>
                <td className="py-3 pr-4"><Link href={p.path} className="link-underline text-chalk">{p.kitType ? `${KIT_LABEL[p.kitType]} dres` : p.title}{/golmanski/i.test(p.title) ? " · golmanski" : ""}{/dugi rukav/i.test(p.title) ? " · dugi rukav" : ""}</Link>
                  <span className="mt-0.5 block text-sm text-steel sm:hidden">{p.version === "player" ? "Player" : p.version === "fan" ? "Fan" : ""}{p.sizes.length ? ` · ${sizeRange(p.sizes)}` : ""}</span></td>
                <td className="hidden py-3 pr-4 sm:table-cell">{p.version === "player" ? "Player" : p.version === "fan" ? "Fan" : "—"}</td>
                <td className="hidden py-3 pr-4 whitespace-nowrap sm:table-cell">{p.sizes.length ? sizeRange(p.sizes) : "na upit"}</td>
                <td className="py-3 pl-3 text-right align-top whitespace-nowrap text-chalk">{p.price != null ? rsd(p.price) : "na upit"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {faq.length > 0 && (
        <div className="mt-12">
          <h2 className="display display-md">Česta pitanja — {team.name} dres</h2>
          <div className="mt-6 divide-y divide-line border-y border-line">
            {faq.map((f) => (
              <details key={f.q} className="group">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-5 text-[1.0625rem] font-semibold [&::-webkit-details-marker]:hidden">
                  <h3 className="font-semibold">{f.q}</h3>
                  <span aria-hidden className="text-xl text-lime transition-transform duration-300 group-open:rotate-45">+</span>
                </summary>
                <p className="max-w-[62ch] pb-6 text-silver">{f.a}</p>
              </details>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
