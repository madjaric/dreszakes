"use client";
import Image from "next/image";
import Link from "next/link";
import { useMemo, useState } from "react";
import { fold } from "@/lib/search";

export type FinderLeague = { slug: string; name: string; country: string | null; path: string };
export type FinderClub = { slug: string; name: string; leagueSlug: string; path: string; status: "active" | "coming_soon" | "draft"; image?: string | null; count?: number };

const STATUS: Record<FinderClub["status"], string> = { active: "Dostupno", coming_soon: "Na upit", draft: "U pripremi" };

export default function ClubFinder({ leagues, clubs }: { leagues: FinderLeague[]; clubs: FinderClub[] }) {
  const [league, setLeague] = useState<string>("all");
  const [q, setQ] = useState("");
  const list = useMemo(() => {
    const f = fold(q);
    return clubs.filter((c) => (league === "all" || c.leagueSlug === league) && (!f || fold(c.name).includes(f)));
  }, [clubs, league, q]);
  const tab = (active: boolean) =>
    `h-10 shrink-0 border px-4 text-[0.6875rem] font-bold uppercase tracking-[0.18em] transition-colors ${active ? "border-lime bg-lime text-ink" : "border-line text-silver hover:border-silver hover:text-chalk"}`;

  return (
    <div>
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div role="tablist" aria-label="Liga" className="no-scrollbar -mx-[var(--gutter)] flex gap-1 overflow-x-auto px-[var(--gutter)] lg:mx-0 lg:px-0">
          <button type="button" role="tab" aria-selected={league === "all"} onClick={() => setLeague("all")} className={tab(league === "all")}>Sve lige</button>
          {leagues.map((l) => (
            <button key={l.slug} type="button" role="tab" aria-selected={league === l.slug} onClick={() => setLeague(l.slug)} className={tab(league === l.slug)}>{l.name}</button>
          ))}
        </div>
        <div className="lg:w-72">
          <label htmlFor="club-q" className="sr-only">Pretraži klub</label>
          <input id="club-q" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Pretraži klub" className="field !min-h-10 !py-2 text-sm" autoComplete="off" />
        </div>
      </div>

      <ul className="mt-8 grid grid-cols-2 border-l border-t border-line sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5" aria-live="polite">
        {list.map((c, i) => (
          <li key={c.slug} className="border-b border-r border-line">
            <Link href={c.path} className="group relative flex aspect-[5/4] flex-col justify-between overflow-hidden p-4">
              {c.image && (
                <>
                  <Image src={c.image} alt="" fill sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 20vw" className="object-cover opacity-45 transition-[opacity,transform] duration-700 ease-[var(--ease-out-expo)] group-hover:scale-105 group-hover:opacity-90" />
                  <span className="absolute inset-0 bg-gradient-to-t from-ink via-ink/55 to-ink/20 transition-opacity duration-500 group-hover:opacity-70" aria-hidden />
                </>
              )}
              <span className="relative flex items-center justify-between text-[0.625rem] font-semibold uppercase tracking-[0.18em] text-silver">
                <span>{String(i + 1).padStart(2, "0")}</span>
                <span className={c.status === "draft" ? "text-steel" : "text-lime"}>{c.count ? `${c.count} ${c.count === 1 ? "dres" : "dresova"}` : STATUS[c.status]}</span>
              </span>
              <span className="display relative text-[clamp(1.25rem,2.2vw,2rem)] leading-[0.92]">{c.name}</span>
            </Link>
          </li>
        ))}
      </ul>
      {list.length === 0 && <p className="mt-8 text-silver">Nema kluba za „{q}”.</p>}
      {league !== "all" && (
        <Link href={leagues.find((l) => l.slug === league)?.path ?? "/klubovi"} className="btn btn-ghost mt-8">
          Cela kolekcija: {leagues.find((l) => l.slug === league)?.name}
        </Link>
      )}
    </div>
  );
}
