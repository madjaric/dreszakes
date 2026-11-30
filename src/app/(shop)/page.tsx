import Image from "next/image";
import { openGraph } from "@/lib/og";
import Link from "next/link";
import type { Metadata } from "next";
import { getCatalog, isBuyable, teamCards } from "@/lib/catalog";
import { KIT_LABEL, VERSION_LABEL, rsd } from "@/lib/format";
import { leaguePath } from "@/lib/paths";
import { toCard } from "@/lib/types";
import Hero from "@/components/home/Hero";
import ProductRail from "@/components/home/ProductRail";
import { railData } from "@/lib/rail";
import ClubFinder from "@/components/home/ClubFinder";
import MysteryBox from "@/components/home/MysteryBox";
import ProductCard from "@/components/ProductCard";
import SectionHead from "@/components/SectionHead";
import { FAQS } from "@/lib/content";
import type { HangerItem } from "@/three/hangerStore";
import heroManifest from "@/three/hero-manifest.json";

export const metadata: Metadata = {
  alternates: { canonical: "/" },
  openGraph: openGraph(
    "Fudbalski dresovi klubova i reprezentacija",
    "Fudbalski dresovi reprezentacija za Svetsko prvenstvo 2026 i klupske kolekcije sezone 2026/27. Fan i Player verzija, Mystery Dres. Dostava širom Srbije.",
    "/",
  ),
};

export default async function Home() {
  const c = await getCatalog();
  const s = c.settings;
  const active = c.products.filter((p) => p.status === "active" && p.kind === "jersey");

  // The 3D rack shows the jerseys prepared by scripts/build-hero.mjs. hero-jerseys/map.json links
  // each one to a product ("<product-slug>") or to a club collection ("team:<team-slug>").
  // Anything unmatched leads to the shop under a name derived from the file.
  const titleCase = (s: string) => s.replace(/-/g, " ").replace(/\b\w/g, (m) => m.toUpperCase());
  const hanger: HangerItem[] = (heroManifest.items as { id: string; src: string; aspect: number; product: string | null }[]).map((h) => {
    const base = { slug: h.id, image: h.src, aspect: h.aspect };
    const ref = h.product ?? "";
    if (ref.startsWith("team:")) {
      const t = c.teams.find((x) => x.slug === ref.slice(5));
      const count = t ? c.products.filter((p) => p.teamSlug === t.slug && p.status !== "draft").length : 0;
      if (t && count) return { ...base, name: t.name, sub: `${t.leagueName ?? "Klub"} · ${count} ${count === 1 ? "dres" : "dresova"}`, price: null, path: t.path, buyable: false, kind: "team" as const };
      return { ...base, name: titleCase(ref.slice(5)), sub: "Pitaj za dostupnost", price: null, path: "/prodavnica", buyable: false, kind: "shop" as const };
    }
    const p = ref ? c.products.find((x) => x.slug === ref && x.status !== "draft") : undefined;
    if (p) return { ...base, name: p.teamName ?? p.title, sub: [p.kitType && KIT_LABEL[p.kitType], p.version && VERSION_LABEL[p.version], p.season].filter(Boolean).join(" · "), price: p.price, path: p.path, buyable: isBuyable(p), kind: "product" as const };
    return { ...base, name: titleCase(h.id.replace(/^\d+-/, "")), sub: "Kolekcija 2026/27", price: null, path: "/prodavnica", buyable: false, kind: "shop" as const };
  });
  const heroStats = [
    { v: String(c.products.filter((p) => p.status !== "draft").length), k: "Dresova" },
    { v: String(new Set(c.products.filter((p) => p.status !== "draft" && p.teamKind === "club").map((p) => p.teamSlug)).size), k: "Klubova" },
    { v: String(c.teams.filter((t) => t.kind === "national").length), k: "Reprezentacija" },
  ];

  const withPhoto = active.filter((p) => p.images.front);
  // Season 26/27 = the club collections; World Cup kits follow.
  const published = c.products.filter((p) => p.kind === "jersey" && p.status !== "draft" && p.images.front);
  const mix = (list: typeof published) => {
    // Interleave teams so the rail does not show one club five times in a row.
    const byTeam = new Map<string, typeof published>();
    for (const p of list) byTeam.set(p.teamSlug ?? p.slug, [...(byTeam.get(p.teamSlug ?? p.slug) ?? []), p]);
    const out: typeof published = [];
    for (let i = 0; out.length < list.length; i++) for (const g of byTeam.values()) if (g[i]) out.push(g[i]);
    return out;
  };
  const newest = [...mix(published.filter((p) => p.teamKind === "club")), ...mix(published.filter((p) => p.teamKind !== "club"))].slice(0, 220).map(toCard);
  const clubProducts = published.filter((p) => p.teamKind === "club").length;
  const featuredRaw = active.filter((p) => p.featured);
  const featured = (featuredRaw.length ? featuredRaw : s.hangerTeams.map((t) => active.find((p) => p.teamSlug === t && p.kitType === "home" && p.version === "player")).filter((p): p is NonNullable<typeof p> => !!p))
    .slice(0, 8)
    .map(toCard);

  const clubLeagues = c.leagues.filter((l) => l.kind === "club");
  const clubs = clubLeagues.flatMap((l) => teamCards(c, l.slug).map((t) => ({ slug: t.team.slug, name: t.team.name, leagueSlug: l.slug, path: t.team.path, status: t.status, image: t.image, count: t.count })));
  const nationals = c.teams.filter((t) => t.kind === "national");
  const confs = [...new Set(nationals.map((t) => t.conf).filter(Boolean))] as string[];
  const mystery = c.products.find((p) => p.kind === "mystery" && p.status === "active");
  const retro = c.products.filter((p) => p.retro && p.status === "active").slice(0, 4).map(toCard);
  const prices = active.map((p) => p.price).filter((x): x is number => x != null);

  const faqLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: FAQS.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqLd) }} />
      <Hero items={hanger} stats={heroStats} />

      {/* 02 — New season */}
      <section id="nova-sezona" className="border-t border-line py-20 md:py-28" aria-labelledby="h-nova">
        <div className="shell mb-10">
          <SectionHead id="h-nova" index="02" eyebrow="Nova sezona" title={<>Kolekcija <span className="serif-accent text-lime">2026/27</span></>} lead="Domaći, gostujući i treći dresovi klubova i reprezentacija, u Fan i Player verziji." link={{ href: "/prodavnica", label: "Svi dresovi" }} />
        </div>
        <ProductRail {...railData(newest)} />
      </section>

      {/* 03 — Club football */}
      <section className="border-t border-line bg-coal py-20 md:py-28" aria-labelledby="h-klubovi">
        <div className="shell">
          <SectionHead id="h-klubovi" index="03" eyebrow="Klupski fudbal" title={<>Izaberi svoj klub</>} lead={`${clubProducts} dresova sezone 26/27 · ${clubs.filter((x) => x.status !== "draft").length} klubova sa fotografijama, u ${clubLeagues.length} kolekcija.`} link={{ href: "/klubovi", label: "Sve lige" }} />
          <div className="mt-10" data-reveal>
            <ClubFinder leagues={clubLeagues.map((l) => ({ slug: l.slug, name: l.name, country: l.country, path: leaguePath(l.slug) }))} clubs={clubs} />
          </div>
        </div>
      </section>

      {/* National teams */}
      <section className="border-t border-line py-20 md:py-28" aria-labelledby="h-rep">
        <div className="shell">
          <SectionHead id="h-rep" index="04" eyebrow="Reprezentacije" title={<>Svetsko prvenstvo <span className="serif-accent">2026</span></>} lead={`${nationals.length} reprezentacija, domaći i gostujući dresovi.`} link={{ href: "/world-cup", label: "Cela kolekcija" }} />
          <div className="mt-10 grid gap-x-10 gap-y-8 sm:grid-cols-2 lg:grid-cols-3" data-reveal>
            {confs.map((conf) => (
              <div key={conf}>
                <h3 className="eyebrow mb-3 border-b border-line pb-3">{conf}</h3>
                <ul className="flex flex-wrap gap-x-4">
                  {nationals.filter((t) => t.conf === conf).map((t) => (
                    <li key={t.slug}>
                      <Link href={t.path} className="link-underline inline-block py-2.5 text-[0.9375rem] text-silver hover:text-chalk">{t.name}</Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 05 — Mystery */}
      {mystery && (
        <section className="relative overflow-hidden border-t border-line bg-ink py-20 md:py-28" aria-labelledby="h-mystery">
          <div className="shell grid items-center gap-10 lg:grid-cols-2">
            <div className="order-2 lg:order-1" data-reveal>
              <SectionHead id="h-mystery" index="05" eyebrow="Mystery Dres" title={<>Odmotaj svoj <span className="serif-accent text-lime">sledeći</span> dres</>} />
              <p className="mt-6 max-w-[46ch] text-silver">{mystery.description}</p>
              <dl className="mt-8 grid max-w-md grid-cols-[auto_1fr] gap-x-6 gap-y-3 border-t border-line pt-6 text-[0.9375rem]">
                <dt className="eyebrow pt-1">Cena</dt>
                <dd className="font-semibold">{mystery.price != null && rsd(mystery.price)}</dd>
                <dt className="eyebrow pt-1">Šta biraš</dt>
                <dd className="text-silver">Samo veličinu ({mystery.sizes.join(", ")}). Klub ili reprezentacija su iznenađenje.</dd>
                {prices.length > 0 && (
                  <>
                    <dt className="eyebrow pt-1">Šta dobijaš</dt>
                    <dd className="text-silver">Jedan dres iz naše kolekcije, čija je redovna cena {rsd(Math.min(...prices))}–{rsd(Math.max(...prices))}.</dd>
                  </>
                )}
                <dt className="eyebrow pt-1">Isporuka</dt>
                <dd className="text-silver">{s.deliveryText}.</dd>
              </dl>
              <Link href={mystery.path} className="btn btn-lime mt-8">Naruči Mystery Dres</Link>
            </div>
            <div className="order-1 lg:order-2"><MysteryBox /></div>
          </div>
        </section>
      )}

      {/* Retro — renders only when real retro products exist */}
      {retro.length > 0 && (
        <section className="border-t border-sepia bg-paper py-20 text-sepia md:py-28" aria-labelledby="h-retro">
          <div className="shell">
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-rust">Retro kolekcija</p>
            <h2 id="h-retro" className="mt-3 font-serif text-[clamp(3rem,9vw,8rem)] italic leading-[0.9]">Dresovi koji pamte.</h2>
            <div className="mt-12 grid grid-cols-2 gap-5 lg:grid-cols-4 [&_h3]:text-sepia [&_p]:text-sepia/70">
              {retro.map((p) => <ProductCard key={p.slug} p={p} />)}
            </div>
            <Link href="/retro" className="mt-10 inline-flex h-12 items-center border border-sepia px-7 text-xs font-bold uppercase tracking-[0.18em] transition-colors hover:bg-sepia hover:text-paper">Cela retro kolekcija</Link>
          </div>
        </section>
      )}

      {/* 06 — The details */}
      <section className="border-t border-line bg-coal py-20 md:py-28" aria-labelledby="h-detalji">
        <div className="shell grid gap-12 lg:grid-cols-[1.25fr_1fr] lg:items-center">
          <figure className="relative overflow-hidden" data-reveal="mask">
            <Image src="/images/fan-vs-player.webp" alt="Detalj grba izbliza: levo Fan verzija, desno Player verzija" width={1200} height={562} sizes="(max-width: 1024px) 100vw, 55vw" className="w-full" />
            <figcaption className="absolute inset-x-0 bottom-0 flex justify-between bg-gradient-to-t from-ink/90 to-transparent px-4 pb-3 pt-10 text-xs font-bold uppercase tracking-[0.18em]">
              <span>Fan</span><span className="text-lime">Player</span>
            </figcaption>
          </figure>
          <div data-reveal>
            <SectionHead id="h-detalji" index="06" eyebrow="Detalji" title={<>Fan ili <span className="serif-accent text-lime">Player</span></>} />
            <div className="mt-8 grid gap-8 sm:grid-cols-2">
              <div>
                <h3 className="display display-sm">Fan verzija</h3>
                <ul className="mt-4 space-y-2.5 border-t border-line pt-4 text-[0.9375rem] text-silver">
                  <li>Regularni kroj</li><li>Standardni sportski materijal</li><li>Za navijanje i svakodnevno nošenje</li>
                </ul>
              </div>
              <div>
                <h3 className="display display-sm text-lime">Player verzija</h3>
                <ul className="mt-4 space-y-2.5 border-t border-line pt-4 text-[0.9375rem] text-silver">
                  <li>Uži, atletski kroj</li><li>Lagani premium materijal</li><li>Oštriji, slojeviti detalji grba</li>
                </ul>
              </div>
            </div>
            <Link href="/vodic-za-velicine" className="btn btn-ghost mt-8">Vodič za veličine</Link>
          </div>
        </div>
      </section>

      {/* 07 — Featured */}
      {featured.length > 0 && (
        <section className="border-t border-line py-20 md:py-28" aria-labelledby="h-izdvojeno">
          <div className="shell">
            <SectionHead id="h-izdvojeno" index="07" eyebrow="Izdvojeno" title={<>Player izbor</>} link={{ href: "/prodavnica?verzija=player", label: "Sve Player verzije" }} />
            <div className="mt-10 grid grid-cols-2 gap-x-4 gap-y-10 md:gap-x-6 lg:grid-cols-4">
              {featured.map((p, i) => (
                <div key={p.slug} data-reveal style={{ "--d": `${(i % 4) * 70}ms` } as React.CSSProperties}>
                  <ProductCard p={p} sizes="(max-width: 1024px) 50vw, 25vw" />
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Ordering facts + FAQ */}
      <section className="border-t border-line bg-coal py-20 md:py-28" aria-labelledby="h-faq">
        <div className="shell grid gap-14 lg:grid-cols-[1fr_1.3fr]">
          <div>
            <SectionHead id="h-faq" index="08" eyebrow="Kupovina" title={<>Kako poručiti</>} />
            <ul className="mt-8 divide-y divide-line border-y border-line text-[0.9375rem]">
              <li className="flex justify-between gap-6 py-4"><span className="eyebrow pt-1">Dostava</span><span className="text-right text-silver">{s.deliveryText}{s.freeShipping ? " · besplatna" : ""}</span></li>
              <li className="flex justify-between gap-6 py-4"><span className="eyebrow pt-1">Potvrda</span><span className="text-right text-silver">Porudžbinu potvrđuješ putem WhatsApp-a</span></li>
              {s.freeMysteryAt > 0 && <li className="flex justify-between gap-6 py-4"><span className="eyebrow pt-1">Akcija</span><span className="text-right text-silver">Uz {s.freeMysteryAt}+ dresa — jedan Mystery Dres gratis</span></li>}
            </ul>
            <Link href="/dostava-i-narucivanje" className="btn btn-ghost mt-8">Dostava i naručivanje</Link>
          </div>
          <div className="divide-y divide-line border-y border-line">
            {FAQS.map((f) => (
              <details key={f.q} className="group">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-5 text-[1.0625rem] font-semibold [&::-webkit-details-marker]:hidden">
                  {f.q}
                  <span aria-hidden className="text-xl text-lime transition-transform duration-300 group-open:rotate-45">+</span>
                </summary>
                <p className="max-w-[62ch] pb-6 text-silver">{f.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* 08 — Brand statement */}
      <section className="relative overflow-hidden border-t border-line py-28 md:py-40" aria-labelledby="h-brand">
        <div className="pointer-events-none absolute inset-0 opacity-[0.16]" aria-hidden>
          <div className="flex h-full animate-[marquee_60s_linear_infinite] items-center gap-10 [width:max-content]">
            {[...withPhoto.slice(0, 14), ...withPhoto.slice(0, 14)].map((p, i) => (
              <div key={i} className="relative h-[70%] w-[22vw] min-w-[180px] shrink-0">
                <Image src={p.images.front!} alt="" fill sizes="22vw" className="object-contain invert-0 mix-blend-screen grayscale" loading="lazy" />
              </div>
            ))}
          </div>
        </div>
        <div className="shell relative text-center">
          <h2 id="h-brand" className="display display-lg" data-reveal>
            Više od dresa.<br /><span className="text-lime">Deo igre.</span>
          </h2>
          <Link href="/prodavnica" className="btn btn-lime mt-10" data-reveal>Istraži Dres za Keš</Link>
        </div>
      </section>
    </>
  );
}
