import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getCatalog } from "@/lib/catalog";
import { CollectionHero, TeamGrid, collectionLd, heroShots, themeOf, versionPrices } from "@/components/collection/Collections";
import { openGraph } from "@/lib/og";
import { whatsappUrl } from "@/lib/whatsapp";

const TITLE = "World Cup 2026 dresovi — 48 reprezentacija";
const DESC =
  "Dresovi svih 48 reprezentacija za Svetsko prvenstvo 2026: Argentina, Brazil, Nemačka, Portugal, Francuska i ostali. Fan i Player verzija, dostava širom Srbije.";

export const metadata: Metadata = { title: TITLE, description: DESC, alternates: { canonical: "/world-cup" }, openGraph: openGraph(TITLE, DESC, "/world-cup") };

export default async function WorldCupPage() {
  const c = await getCatalog();
  const league = c.leagues.find((l) => l.slug === "world-cup");
  if (!league) notFound();
  const theme = themeOf(league.theme);
  const teams = c.teams.filter((t) => t.leagueSlug === league.slug);
  const crumbs = [{ name: "Početna", href: "/" }, { name: "SP 2026", href: "/world-cup" }];
  const wc = c.products.filter((p) => p.leagueSlug === league.slug);
  const confs = [...new Set(teams.map((t) => t.conf).filter(Boolean))] as string[];
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(collectionLd(league.name, DESC, "/world-cup", crumbs, teams.map((t) => ({ name: `${t.name} dres 2026`, path: t.path })))) }} />
      <CollectionHero eyebrow="Reprezentacije" title="Svetsko prvenstvo 2026" kicker="Dresovi reprezentacija" lead={league.tagline} theme={theme} crumbs={crumbs} stats={[{ k: "Reprezentacija", v: String(teams.length) }]} mark="world" shots={heroShots(wc, (p) => p.teamSlug ?? p.slug)} prices={versionPrices(wc)} waHref={whatsappUrl(c.settings.whatsappNumber, "Zdravo! Zanima me dres reprezentacije za SP 2026.")} cta={{ href: "#kolekcija", label: "Izaberi reprezentaciju" }} />
      <div id="kolekcija" className="shell py-14 md:py-20">
        <nav aria-label="Konfederacije" className="no-scrollbar -mx-[var(--gutter)] mb-10 flex gap-1 overflow-x-auto px-[var(--gutter)]">
          {confs.map((cf) => (
            <a key={cf} href={`#${encodeURIComponent(cf)}`} className="flex h-10 shrink-0 items-center border border-line px-4 text-xs font-bold uppercase tracking-[0.18em] text-silver transition-colors hover:border-silver hover:text-chalk">{cf}</a>
          ))}
        </nav>
        <TeamGrid c={c} league={league} accent={theme.accent} />
        <div className="mt-20 grid gap-x-10 gap-y-8 border-t border-line pt-12 sm:grid-cols-2 lg:grid-cols-3">
          {confs.map((cf) => (
            <section key={cf} id={cf} aria-label={cf}>
              <h2 className="eyebrow mb-3">{cf}</h2>
              <ul className="flex flex-wrap gap-x-4">
                {teams.filter((t) => t.conf === cf).map((t) => <li key={t.slug}><a href={t.path} className="link-underline inline-block py-2.5 text-[0.9375rem] text-silver hover:text-chalk">{t.name}</a></li>)}
              </ul>
            </section>
          ))}
        </div>
      </div>
    </>
  );
}
