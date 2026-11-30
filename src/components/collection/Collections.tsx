import Link from "next/link";
import type { Catalog } from "@/lib/catalog";
import { teamCards } from "@/lib/catalog";
import { KIT_LABEL, STATUS_LABEL, rsd, seasonShort } from "@/lib/format";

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

export function CollectionHero({ eyebrow, title, kicker, lead, theme, crumbs, stats }: { eyebrow: string; title: string; kicker?: string; lead?: string | null; theme: Theme; crumbs: { name: string; href: string }[]; stats?: { k: string; v: string }[] }) {
  const al = theme.align === "center" ? "items-center text-center" : theme.align === "right" ? "items-end text-right" : "items-start";
  return (
    <header className="relative overflow-hidden border-b border-line pt-[var(--header-h)]" style={{ "--accent": theme.accent } as React.CSSProperties}>
      <div className="pointer-events-none absolute inset-0" style={{ backgroundImage: theme.pattern }} aria-hidden />
      <div className={`pointer-events-none absolute -bottom-[0.16em] ${theme.align === "right" ? "left-[var(--gutter)]" : "right-[var(--gutter)]"} display select-none text-[clamp(9rem,34vw,34rem)] leading-none text-transparent [-webkit-text-stroke:1px_#262b30]`} aria-hidden>{theme.word}</div>
      <div className={`shell relative flex flex-col ${al} pb-14 pt-10 md:pb-20 md:pt-16`}>
        <nav aria-label="Putanja" className="eyebrow -my-3 flex flex-wrap items-center gap-x-2">
          {crumbs.map((c, i) => (
            <span key={c.href} className="flex items-center gap-2">
              {i > 0 && <span aria-hidden>/</span>}
              {i < crumbs.length - 1 ? <Link href={c.href} className="link-underline inline-block py-3.5 hover:text-chalk">{c.name}</Link> : <span className="text-chalk" aria-current="page">{c.name}</span>}
            </span>
          ))}
        </nav>
        <p className="eyebrow mt-10" style={{ color: theme.accent }}>{eyebrow}</p>
        <h1 className="display display-xl mt-3 max-w-[12ch]">
          {title}
          {/* Smaller second line keeps the big name as the visual, while the heading reads "<Klub> dresovi 2026/27". */}
          {kicker && <span className="mt-3 block font-sans text-[clamp(1rem,2.2vw,1.35rem)] font-semibold leading-snug normal-case tracking-normal text-silver"> {kicker}</span>}
        </h1>
        {lead && <p className="mt-6 max-w-[48ch] text-[1.0625rem] text-silver">{lead}</p>}
        {stats && stats.length > 0 && (
          <dl className="mt-10 flex flex-wrap gap-x-10 gap-y-4">
            {stats.map((s) => (
              <div key={s.k} className={theme.align === "right" ? "text-right" : theme.align === "center" ? "text-center" : ""}>
                <dd className="display text-4xl" style={{ color: theme.accent }}>{s.v}</dd>
                <dt className="eyebrow mt-1">{s.k}</dt>
              </div>
            ))}
          </dl>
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
