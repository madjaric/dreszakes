import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getCatalog } from "@/lib/catalog";
import { leaguePath } from "@/lib/paths";
import { whatsappUrl } from "@/lib/whatsapp";
import { CLUB_FORMS } from "@/lib/club-seo";
import { ClubGuide, CollectionHero, SiblingClubs, clubFaq, TeamCollection, clubSummary, collectionLd, heroShots, themeOf, versionPrices } from "@/components/collection/Collections";
import { KIT_LABEL, rsd } from "@/lib/format";
import { openGraph, teamImage } from "@/lib/og";

type Props = { params: Promise<{ league: string; club: string }> };

async function resolve(leagueSlug: string, clubSlug: string) {
  const c = await getCatalog();
  const league = c.leagues.find((l) => l.slug === leagueSlug && l.kind === "club");
  const team = c.teams.find((t) => t.slug === clubSlug && t.leagueSlug === leagueSlug);
  return { c, league: league ?? null, team: team ?? null };
}

export async function generateStaticParams() {
  const c = await getCatalog();
  return c.teams.filter((t) => t.kind === "club" && t.leagueSlug).map((t) => ({ league: t.leagueSlug!, club: t.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { league, club } = await params;
  const { c, team } = await resolve(league, club);
  if (!team) return {};
  const live = c.products.filter((p) => p.teamSlug === team.slug && p.status !== "draft");
  const prices = live.map((p) => p.price).filter((x): x is number => x != null);
  const from = prices.length ? Math.min(...prices) : null;
  const title = from != null ? `${team.name} dres 2026/27 od ${rsd(from)}` : `${team.name} dres 2026/27`;
  const kits = (["home", "away", "third"] as const).filter((k) => live.some((p) => p.kitType === k)).map((k) => KIT_LABEL[k].toLowerCase());
  const min = (v: string) => { const ps = live.filter((p) => p.version === v && p.price != null).map((p) => p.price!); return ps.length ? Math.min(...ps) : null; };
  const fan = min("fan"), player = min("player");
  const vers = [fan != null && `Fan ${rsd(fan)}`, player != null && `Player ${rsd(player)}`].filter(Boolean).join(", ");
  const description = live.length
    ? `${CLUB_FORMS[team.slug] ? `Dres ${CLUB_FORMS[team.slug].gen}` : `${team.name} dresovi`} 2026/27: ${kits.join(", ")} dres${vers ? ` (${vers})` : ""}. Poručivanje preko WhatsApp-a, dostava širom Srbije za 10–14 radnih dana.`
    : `${team.name} dresovi sezone 2026/27. Kolekcija je u pripremi.`;
  return { title, description, alternates: { canonical: team.path }, openGraph: openGraph(title, description, team.path, teamImage(c, (t) => t === team.slug)) };
}

export default async function ClubPage({ params }: Props) {
  const { league: ls, club } = await params;
  const { c, league, team } = await resolve(ls, club);
  if (!league || !team) notFound();
  const theme = themeOf(league.theme);
  const own = c.products.filter((p) => p.teamSlug === team.slug);
  const active = own.filter((p) => p.status !== "draft");
  const faq = clubFaq(c, team, CLUB_FORMS[team.slug]);
  const faqLd = faq.length ? { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: faq.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })) } : null;
  const crumbs = [{ name: "Početna", href: "/" }, { name: "Klubovi", href: "/klubovi" }, { name: league.name, href: leaguePath(league.slug) }, { name: team.name, href: team.path }];
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(collectionLd(`${team.name} dresovi 2026/27`, `Dresovi kluba ${team.name}, sezona 2026/27.`, team.path, crumbs, active.map((p) => ({ name: p.title, path: p.path, updatedAt: p.updatedAt })))) }} />
      {faqLd && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqLd) }} />}
      <CollectionHero eyebrow={`${league.name} · Sezona 2026/27`} title={team.name} kicker="dresovi 2026/27" lead={active.length ? clubSummary(c, team) : "Kolekcija sezone 2026/27 je u pripremi. Cene i fotografije objavljujemo kada dresovi budu dostupni."} theme={theme} crumbs={crumbs} mark={league.theme} shots={heroShots(active, (p) => p.kitType ?? p.slug)} prices={versionPrices(active)} waHref={whatsappUrl(c.settings.whatsappNumber, `Zdravo! Zanima me ${team.name} dres 2026/27.`)} />
      <div id="kolekcija" className="shell py-14 md:py-20">
        {!active.length && (
          <div className="mb-12 flex flex-col gap-4 border border-line bg-coal p-6 sm:flex-row sm:items-center sm:justify-between">
            <p className="max-w-[52ch] text-silver">Želiš da ti javimo kada {team.name} dresovi stignu? Piši nam na WhatsApp.</p>
            <a href={whatsappUrl(c.settings.whatsappNumber, `Zdravo! Javite mi kada budu dostupni dresovi: ${team.name} 2026/27.`)} target="_blank" rel="noopener noreferrer" className="btn btn-ghost shrink-0">Javi mi na WhatsApp</a>
          </div>
        )}
        <TeamCollection c={c} team={team} />
        <ClubGuide c={c} team={team} faq={faq} />
        <SiblingClubs c={c} team={team} leagueName={league.name} />
      </div>
    </>
  );
}
