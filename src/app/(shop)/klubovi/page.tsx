import Link from "next/link";
import type { Metadata } from "next";
import { getCatalog, teamCards } from "@/lib/catalog";
import { leaguePath } from "@/lib/paths";
import { CollectionHero, collectionLd, heroShots, themeOf, versionPrices } from "@/components/collection/Collections";
import ClubsIndex, { type IndexClub, type IndexLeague } from "@/components/collection/ClubsIndex";
import { openGraph } from "@/lib/og";
import { whatsappUrl } from "@/lib/whatsapp";

const TITLE = "Klupski dresovi 2026/27 — top 5 evropskih liga";
const DESC = "Klupske kolekcije fudbalskih dresova sezone 2026/27: Premier League, La Liga, Serie A, Bundesliga i Ligue 1. Domaći, gostujući i treći dresovi, Fan i Player verzija.";

export const metadata: Metadata = { title: TITLE, description: DESC, alternates: { canonical: "/klubovi" }, openGraph: openGraph(TITLE, DESC, "/klubovi") };

export default async function ClubsPage() {
  const c = await getCatalog();
  const leagues = c.leagues.filter((l) => l.kind === "club");
  const clubs: IndexClub[] = leagues.flatMap((l) => teamCards(c, l.slug).map((t) => ({ slug: t.team.slug, name: t.team.name, leagueSlug: l.slug, path: t.team.path, status: t.status, image: t.image, count: t.count })));
  const index: IndexLeague[] = leagues.map((l) => ({ slug: l.slug, name: l.name, country: l.country, theme: l.theme, accent: themeOf(l.theme).accent, path: leaguePath(l.slug) }));
  const crumbs = [{ name: "Početna", href: "/" }, { name: "Klubovi", href: "/klubovi" }];
  const clubProducts = c.products.filter((p) => leagues.some((l) => l.slug === p.leagueSlug));
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(collectionLd("Klupski dresovi 2026/27", DESC, "/klubovi", crumbs, leagues.map((l) => ({ name: l.name, path: leaguePath(l.slug) })))) }} />
      <CollectionHero eyebrow="Klupski fudbal · Sezona 2026/27" title="Klubovi" kicker="Klupski fudbalski dresovi 2026/27" lead={`${clubs.length} klubova iz ${leagues.length} liga. Domaći, gostujući i treći dres, u Fan i Player verziji.`} theme={themeOf("default")} crumbs={crumbs} stats={[{ k: "Klubova", v: String(clubs.length) }]} shots={heroShots(clubProducts, (p) => p.teamSlug ?? p.slug)} prices={versionPrices(clubProducts)} waHref={whatsappUrl(c.settings.whatsappNumber, "Zdravo! Zanima me klupski dres.")} cta={{ href: "#kolekcija", label: "Izaberi klub" }} />

      <div id="kolekcija">
        <ClubsIndex leagues={index} clubs={clubs} />
      </div>

      <section className="shell flex flex-col items-start gap-4 py-14 sm:flex-row sm:items-center sm:justify-between md:py-20" aria-labelledby="h-wc">
        <div>
          <p className="eyebrow">Svetsko prvenstvo 2026</p>
          <h2 id="h-wc" className="display mt-1 text-[clamp(1.7rem,3.6vw,2.8rem)] leading-none">Tražiš dres reprezentacije?</h2>
        </div>
        <Link href="/world-cup" className="btn btn-lime">Dresovi reprezentacija</Link>
      </section>
    </>
  );
}
