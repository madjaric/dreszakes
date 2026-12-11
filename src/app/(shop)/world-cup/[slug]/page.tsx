import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getCatalog } from "@/lib/catalog";
import ProductPage, { productMetadata } from "@/components/product/ProductPage";
import { NATIONAL_FORMS } from "@/lib/club-seo";
import { ClubGuide, CollectionHero, TeamCollection, clubFaq, collectionLd, heroShots, themeOf, versionPrices } from "@/components/collection/Collections";
import { whatsappUrl } from "@/lib/whatsapp";
import { openGraph } from "@/lib/og";

type Props = { params: Promise<{ slug: string }> };

// /world-cup/<team>-<home|away>-<fan|player> → product (URLs preserved from the previous site)
// /world-cup/<team>                         → that national team's collection
async function resolve(slug: string) {
  const c = await getCatalog();
  const product = c.products.find((p) => p.slug === slug && p.teamKind === "national" && p.status !== "draft");
  if (product) return { c, product, team: null };
  const team = c.teams.find((t) => t.slug === slug && t.kind === "national");
  return { c, product: null, team: team ?? null };
}

export async function generateStaticParams() {
  const c = await getCatalog();
  return [
    ...c.products.filter((p) => p.teamKind === "national" && p.status !== "draft").map((p) => ({ slug: p.slug })),
    ...c.teams.filter((t) => t.kind === "national").map((t) => ({ slug: t.slug })),
  ];
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const { product, team } = await resolve(slug);
  if (product) return productMetadata(product);
  if (!team) return {};
  const title = `${team.name} dres 2026 — domaći i gostujući`;
  const g = NATIONAL_FORMS[team.slug]?.gen;
  const description = `${g ? `Dres ${g}` : `${team.name} dres`} 2026, model sa Svetskog prvenstva: domaći i gostujući, Fan i Player verzija. Dostava širom Srbije 10-14 radnih dana.`;
  return { title, description, alternates: { canonical: team.path }, openGraph: openGraph(title, description, team.path, (await getCatalog()).products.find((x) => x.teamSlug === team.slug && x.images.front)?.images.front) };
}

export default async function Page({ params }: Props) {
  const { slug } = await params;
  const { c, product, team } = await resolve(slug);
  if (product) return <ProductPage p={product} />;
  if (!team) notFound();
  const crumbs = [{ name: "Početna", href: "/" }, { name: "SP 2026", href: "/world-cup" }, { name: team.name, href: team.path }];
  const own = c.products.filter((p) => p.teamSlug === team.slug && p.status === "active");
  const faq = clubFaq(c, team, NATIONAL_FORMS[team.slug], "2026");
  const faqLd = faq.length ? { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: faq.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })) } : null;
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(collectionLd(`${team.name} dresovi 2026`, `Dresovi reprezentacije ${team.name} za Svetsko prvenstvo 2026.`, team.path, crumbs, own.map((p) => ({ name: p.title, path: p.path })))) }} />
      {faqLd && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqLd) }} />}
      <CollectionHero eyebrow={`${team.conf ?? "Reprezentacija"} · SP 2026`} title={team.name} kicker="dres za Svetsko prvenstvo 2026" lead="Domaći i gostujući dres, u Fan i Player verziji." theme={themeOf("worldcup")} crumbs={crumbs} shots={heroShots(own, (p) => p.kitType ?? p.slug)} prices={versionPrices(own)} waHref={whatsappUrl(c.settings.whatsappNumber, `Zdravo! Zanima me ${team.name} dres za SP 2026.`)} />
      <div id="kolekcija" className="shell py-14 md:py-20"><TeamCollection c={c} team={team} /><ClubGuide c={c} team={team} faq={faq} label="2026" /></div>
    </>
  );
}
