import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getCatalog } from "@/lib/catalog";
import { leaguePath } from "@/lib/paths";
import { CollectionHero, TeamGrid, collectionLd, heroShots, themeOf, versionPrices } from "@/components/collection/Collections";
import { openGraph, teamImage } from "@/lib/og";
import { whatsappUrl } from "@/lib/whatsapp";

type Props = { params: Promise<{ league: string }> };

async function resolve(slug: string) {
  const c = await getCatalog();
  return { c, league: c.leagues.find((l) => l.slug === slug && l.kind === "club") ?? null };
}

export async function generateStaticParams() {
  const c = await getCatalog();
  return c.leagues.filter((l) => l.kind === "club").map((l) => ({ league: l.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { league: slug } = await params;
  const { c, league } = await resolve(slug);
  if (!league) return {};
  const clubs = c.teams.filter((t) => t.leagueSlug === league.slug).map((t) => t.name);
  const label = /klubovi$/i.test(league.name) || league.name === "Škotska" ? `${league.name} —` : league.name;
  const title = `${label} dresovi 2026/27`;
  const description = `${league.name}: dresovi sezone 2026/27 — ${clubs.slice(0, 4).join(", ")}${clubs.length > 4 ? " i drugi" : ""}. Domaći, gostujući i treći dres, Fan i Player verzija.`;
  return { title, description, alternates: { canonical: leaguePath(league.slug) }, openGraph: openGraph(title, description, leaguePath(league.slug), teamImage(c, (t) => c.teams.some((x) => x.slug === t && x.leagueSlug === league.slug))) };
}

export default async function LeaguePage({ params }: Props) {
  const { league: slug } = await params;
  const { c, league } = await resolve(slug);
  if (!league) notFound();
  const theme = themeOf(league.theme);
  const teams = c.teams.filter((t) => t.leagueSlug === league.slug);
  const published = c.products.filter((p) => p.leagueSlug === league.slug && p.status !== "draft");
  const activeCount = published.length;
  const withProducts = new Set(published.map((p) => p.teamSlug)).size;
  const crumbs = [{ name: "Početna", href: "/" }, { name: "Klubovi", href: "/klubovi" }, { name: league.name, href: leaguePath(league.slug) }];
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(collectionLd(`${league.name} dresovi 2026/27`, `Klupski dresovi lige ${league.name}, sezona 2026/27.`, leaguePath(league.slug), crumbs, teams.map((t) => ({ name: t.name, path: t.path })))) }} />
      <CollectionHero
        eyebrow={`${league.country ?? "Klupski fudbal"} · Sezona 2026/27`}
        title={league.name}
        kicker="klupski dresovi 2026/27"
        lead={league.tagline ?? (activeCount ? "Domaći, gostujući i treći dres, u Fan i Player verziji." : "Kolekcija sezone 2026/27 je u pripremi. Dresovi se pojavljuju ovde čim budu dostupni za poručivanje.")}
        theme={theme}
        crumbs={crumbs}
        stats={[{ k: "Klubova", v: String(withProducts || teams.length) }, { k: "Dresova", v: String(activeCount) }]}
        mark={league.theme}
        shots={heroShots(published, (p) => p.teamSlug ?? p.slug)}
        prices={versionPrices(published)}
        waHref={whatsappUrl(c.settings.whatsappNumber, `Zdravo! Zanima me dres iz kolekcije ${league.name}.`)}
        cta={{ href: "#kolekcija", label: "Izaberi klub" }}
      />
      <div id="kolekcija" className="shell py-14 md:py-20"><TeamGrid c={c} league={league} accent={theme.accent} /></div>
    </>
  );
}
