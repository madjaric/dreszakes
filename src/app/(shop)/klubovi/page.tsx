import Link from "next/link";
import type { Metadata } from "next";
import { getCatalog, teamCards } from "@/lib/catalog";
import { leaguePath } from "@/lib/paths";
import { CollectionHero, collectionLd, themeOf } from "@/components/collection/Collections";
import ClubFinder from "@/components/home/ClubFinder";
import { openGraph } from "@/lib/og";

const TITLE = "Klupski dresovi 2026/27 — top 5 evropskih liga";
const DESC = "Klupske kolekcije fudbalskih dresova sezone 2026/27: Premier League, La Liga, Serie A, Bundesliga i Ligue 1. Domaći, gostujući i treći dresovi, Fan i Player verzija.";

export const metadata: Metadata = { title: TITLE, description: DESC, alternates: { canonical: "/klubovi" }, openGraph: openGraph(TITLE, DESC, "/klubovi") };

export default async function ClubsPage() {
  const c = await getCatalog();
  const leagues = c.leagues.filter((l) => l.kind === "club");
  const clubs = leagues.flatMap((l) => teamCards(c, l.slug).map((t) => ({ slug: t.team.slug, name: t.team.name, leagueSlug: l.slug, path: t.team.path, status: t.status, image: t.image, count: t.count })));
  const crumbs = [{ name: "Početna", href: "/" }, { name: "Klubovi", href: "/klubovi" }];
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(collectionLd("Klupski dresovi 2026/27", DESC, "/klubovi", crumbs, leagues.map((l) => ({ name: l.name, path: leaguePath(l.slug) })))) }} />
      <CollectionHero eyebrow="Klupski fudbal · Sezona 2026/27" title="Klubovi" kicker="Klupski fudbalski dresovi 2026/27" lead={`${clubs.length} klubova iz ${leagues.length} liga. Domaći, gostujući i treći dres, u Fan i Player verziji.`} theme={themeOf("default")} crumbs={crumbs} stats={[{ k: "Liga", v: String(leagues.length) }, { k: "Klubova", v: String(clubs.length) }]} />

      <section className="border-b border-line" aria-label="Lige">
        <ul>
          {leagues.map((l, i) => {
            const th = themeOf(l.theme);
            const n = c.teams.filter((t) => t.leagueSlug === l.slug).length;
            return (
              <li key={l.slug} className="border-b border-line last:border-b-0" data-reveal>
                <Link href={leaguePath(l.slug)} className="group relative block overflow-hidden" style={{ "--accent": th.accent } as React.CSSProperties}>
                  <span className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-700 group-hover:opacity-100" style={{ backgroundImage: th.pattern }} aria-hidden />
                  <span className="shell relative flex items-center justify-between gap-6 py-8 md:py-12">
                    <span className="flex items-baseline gap-5">
                      <span className="eyebrow w-6">0{i + 1}</span>
                      <span className="display display-lg transition-colors duration-500 group-hover:text-[var(--accent)]">{l.name}</span>
                    </span>
                    <span className="hidden text-right sm:block">
                      <span className="eyebrow block">{l.country}</span>
                      <span className="mt-1 block text-sm text-silver">{n} klubova</span>
                    </span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>

      <section className="shell py-16 md:py-24" aria-labelledby="h-find">
        <h2 id="h-find" className="display display-md mb-8">Pronađi klub</h2>
        <ClubFinder leagues={leagues.map((l) => ({ slug: l.slug, name: l.name, country: l.country, path: leaguePath(l.slug) }))} clubs={clubs} />
      </section>
    </>
  );
}
