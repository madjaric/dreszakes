"use client";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { fold } from "@/lib/search";
import LeagueMark from "./LeagueMark";

export type IndexLeague = { slug: string; name: string; country: string | null; theme: string; accent: string; path: string };
export type IndexClub = { slug: string; name: string; leagueSlug: string; path: string; image: string | null; count: number; status: "active" | "coming_soon" | "draft" };

/** Serbian plural: 1 dres, 2–4 dresa, 5+ dresova (11–14 dresova). */
export const plural = (n: number, one: string, few: string, many: string) => {
  const d = n % 10, h = n % 100;
  return d === 1 && h !== 11 ? one : d >= 2 && d <= 4 && (h < 12 || h > 14) ? few : many;
};
const kits = (n: number) => `${n} ${plural(n, "dres", "dresa", "dresova")}`;

function ClubCard({ c, league, accent }: { c: IndexClub; league?: string; accent: string }) {
  return (
    <Link href={c.path} className="group block" style={{ "--accent": accent } as React.CSSProperties}>
      <span className="relative block aspect-[4/5] overflow-hidden border border-line bg-coal transition-colors duration-300 group-hover:border-[var(--accent)] group-focus-visible:border-[var(--accent)]">
        {c.image ? (
          <Image src={c.image} alt="" fill sizes="(max-width: 640px) 40vw, (max-width: 1024px) 24vw, 13vw" className="object-cover transition-transform duration-700 ease-[var(--ease-out-expo)] group-hover:scale-[1.06]" />
        ) : (
          <span className="display absolute inset-0 grid place-items-center text-3xl text-steel" aria-hidden>{c.name.slice(0, 2)}</span>
        )}
        <span className="absolute inset-x-0 bottom-0 h-1 origin-left scale-x-0 bg-[var(--accent)] transition-transform duration-500 ease-[var(--ease-out-expo)] group-hover:scale-x-100" aria-hidden />
      </span>
      <span className="mt-2.5 block text-[0.95rem] font-semibold leading-tight text-chalk">{c.name}</span>
      <span className="mt-0.5 block text-xs text-silver">
        {league ? `${league} · ` : ""}
        {c.count ? kits(c.count) : "U pripremi"}
      </span>
    </Link>
  );
}

export default function ClubsIndex({ leagues, clubs }: { leagues: IndexLeague[]; clubs: IndexClub[] }) {
  const [q, setQ] = useState("");
  const [active, setActive] = useState(leagues[0]?.slug ?? "");
  const nav = useRef<HTMLElement>(null);
  const byLeague = useMemo(() => Object.fromEntries(leagues.map((l) => [l.slug, clubs.filter((c) => c.leagueSlug === l.slug)])), [leagues, clubs]);
  const leagueOf = useMemo(() => Object.fromEntries(leagues.map((l) => [l.slug, l])), [leagues]);
  const hits = useMemo(() => {
    const f = fold(q.trim());
    return f ? clubs.filter((c) => fold(c.name).includes(f) || fold(leagueOf[c.leagueSlug]?.name ?? "").includes(f)) : null;
  }, [q, clubs, leagueOf]);

  // Highlight the league whose section is in the middle of the viewport.
  useEffect(() => {
    if (hits) return;
    const els = leagues.map((l) => document.getElementById(`liga-${l.slug}`)).filter((e): e is HTMLElement => !!e);
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.isIntersecting && setActive(e.target.id.slice(5))),
      { rootMargin: "-35% 0px -60% 0px" },
    );
    els.forEach((e) => io.observe(e));
    return () => io.disconnect();
  }, [leagues, hits]);

  // Keep the active chip visible in the horizontally scrolling bar (without moving the page).
  useEffect(() => {
    const bar = nav.current;
    const chip = bar?.querySelector<HTMLElement>(`[data-league="${active}"]`);
    if (!bar || !chip) return;
    const left = chip.offsetLeft - bar.clientWidth / 2 + chip.clientWidth / 2;
    bar.scrollTo({ left, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  }, [active]);

  return (
    <>
      <div className="sticky top-[var(--header-h)] z-30 border-y border-line bg-ink/90 backdrop-blur-md">
        <div className="shell flex items-center gap-3 py-2.5">
          <nav ref={nav} aria-label="Lige" className="no-scrollbar -mx-[var(--gutter)] flex min-w-0 flex-1 gap-1.5 overflow-x-auto px-[var(--gutter)] [mask-image:linear-gradient(90deg,transparent,#000_12px,#000_calc(100%-24px),transparent)] lg:mx-0 lg:px-0">
            {leagues.map((l) => {
              const on = !hits && active === l.slug;
              return (
                <a
                  key={l.slug}
                  href={`#liga-${l.slug}`}
                  data-league={l.slug}
                  onClick={() => { setQ(""); setActive(l.slug); }}
                  aria-current={on ? "location" : undefined}
                  className={`flex h-11 shrink-0 items-center gap-2.5 border px-3 text-[0.8rem] font-semibold transition-colors ${on ? "border-[var(--accent)] bg-white/[0.06] text-chalk" : "border-line text-silver hover:border-silver hover:text-chalk"}`}
                  style={{ "--accent": l.accent } as React.CSSProperties}
                >
                  <LeagueMark theme={l.theme} className="h-[14px] w-[21px]" />
                  <span className="whitespace-nowrap">{l.name}</span>
                  <span className="text-xs tabular-nums text-steel">{byLeague[l.slug]?.length ?? 0}</span>
                </a>
              );
            })}
          </nav>
          <div className="hidden w-64 shrink-0 lg:block">
            <label htmlFor="club-q" className="sr-only">Pretraži klub ili ligu</label>
            <input id="club-q" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Pretraži klub ili ligu" className="field !min-h-10 !py-2 text-sm" autoComplete="off" />
          </div>
        </div>
      </div>

      <div className="shell pt-5 lg:hidden">
        <label htmlFor="club-q-m" className="sr-only">Pretraži klub ili ligu</label>
        <input id="club-q-m" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Pretraži klub ili ligu" className="field !min-h-11 !py-2 text-sm" autoComplete="off" />
      </div>

      {hits ? (
        <section className="shell py-10" aria-live="polite" aria-label="Rezultati pretrage">
          <p className="eyebrow mb-5">{hits.length ? `${hits.length} ${plural(hits.length, "klub", "kluba", "klubova")}` : `Nema kluba za „${q}”`}</p>
          <ul className="grid grid-cols-2 gap-x-3 gap-y-6 sm:grid-cols-4 lg:grid-cols-6 xl:grid-cols-8">
            {hits.map((c) => (
              <li key={c.slug}><ClubCard c={c} league={leagueOf[c.leagueSlug]?.name} accent={leagueOf[c.leagueSlug]?.accent ?? "#c6ff3d"} /></li>
            ))}
          </ul>
        </section>
      ) : (
        leagues.map((l) => {
          const list = byLeague[l.slug] ?? [];
          return (
            <section key={l.slug} id={`liga-${l.slug}`} aria-labelledby={`h-${l.slug}`} className="scroll-mt-[64px] border-b border-line py-9 md:py-12">
              <div className="shell">
                <div className="mb-5 flex items-end justify-between gap-4">
                  <div className="flex min-w-0 items-center gap-4">
                    <LeagueMark theme={l.theme} className="h-8 w-12 md:h-10 md:w-[60px]" />
                    <div className="min-w-0">
                      <p className="eyebrow">{[l.country, `${list.length} ${plural(list.length, "klub", "kluba", "klubova")}`].filter(Boolean).join(" · ")}</p>
                      <h2 id={`h-${l.slug}`} className="display mt-1 text-[clamp(1.7rem,3.6vw,2.8rem)] leading-none">
                        <Link href={l.path} className="transition-colors hover:text-[var(--accent)]" style={{ "--accent": l.accent } as React.CSSProperties}>{l.name}</Link>
                      </h2>
                    </div>
                  </div>
                  <Link href={l.path} className="-mr-2 inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center px-2 text-sm font-semibold text-silver underline decoration-line underline-offset-4 transition-colors hover:text-chalk hover:decoration-lime">
                    <span className="hidden sm:inline">Cela liga </span>→<span className="sr-only sm:hidden"> {l.name}</span>
                  </Link>
                </div>
                <ul className="no-scrollbar -mx-[var(--gutter)] flex snap-x snap-mandatory scroll-px-[var(--gutter)] gap-3 overflow-x-auto px-[var(--gutter)] sm:mx-0 sm:grid sm:grid-cols-4 sm:gap-y-6 sm:overflow-visible sm:px-0 lg:grid-cols-6 xl:grid-cols-8">
                  {list.map((c) => (
                    <li key={c.slug} className="w-[38vw] max-w-[180px] shrink-0 snap-start sm:w-auto sm:max-w-none">
                      <ClubCard c={c} accent={l.accent} />
                    </li>
                  ))}
                </ul>
              </div>
            </section>
          );
        })
      )}
    </>
  );
}
