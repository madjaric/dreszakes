import Image from "next/image";
import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ARTICLES, articleBySlug, type Block } from "@/lib/saveti";
import { abs, SITE_NAME } from "@/lib/paths";
import { openGraph } from "@/lib/og";

type Props = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return ARTICLES.map((a) => ({ slug: a.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const a = articleBySlug((await params).slug);
  if (!a) return {};
  const path = `/saveti/${a.slug}`;
  return {
    title: a.seoTitle,
    description: a.description,
    alternates: { canonical: path },
    openGraph: { ...openGraph(a.seoTitle, a.description, path, a.image), type: "article", publishedTime: a.published, modifiedTime: a.modified },
  };
}

/** Renders "[text](/path)" as internal links; everything else is plain text. */
function Rich({ text }: { text: string }) {
  const out: React.ReactNode[] = [];
  const re = /\[([^\]]+)\]\((\/[^)\s]*)\)/g;
  let last = 0;
  for (const m of text.matchAll(re)) {
    if (m.index! > last) out.push(text.slice(last, m.index));
    out.push(<Link key={m.index} href={m[2]} className="text-chalk underline decoration-lime underline-offset-4 hover:text-lime">{m[1]}</Link>);
    last = m.index! + m[0].length;
  }
  out.push(text.slice(last));
  return <>{out}</>;
}

function BlockView({ b }: { b: Block }) {
  if ("h2" in b) return <h2 className="display display-md mt-12">{b.h2}</h2>;
  if ("ul" in b) return <ul className="mt-5 list-disc space-y-2.5 pl-5 text-silver marker:text-lime">{b.ul.map((x) => <li key={x}><Rich text={x} /></li>)}</ul>;
  return <p className="mt-5 text-[1.0625rem] leading-relaxed text-silver"><Rich text={b.p} /></p>;
}

const fmt = (d: string) => new Date(d).toLocaleDateString("sr-Latn-RS", { day: "numeric", month: "long", year: "numeric" });

export default async function ArticlePage({ params }: Props) {
  const a = articleBySlug((await params).slug);
  if (!a) notFound();
  const path = `/saveti/${a.slug}`;
  const others = ARTICLES.filter((x) => x.slug !== a.slug);
  const ld = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Article",
        headline: a.title,
        description: a.description,
        image: [abs(a.image)],
        datePublished: a.published,
        dateModified: a.modified,
        inLanguage: "sr-RS",
        mainEntityOfPage: abs(path),
        author: { "@type": "Organization", name: SITE_NAME, url: abs("/") },
        publisher: { "@id": abs("/#organization") },
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Početna", item: abs("/") },
          { "@type": "ListItem", position: 2, name: "Saveti", item: abs("/saveti") },
          { "@type": "ListItem", position: 3, name: a.title, item: abs(path) },
        ],
      },
    ],
  };
  return (
    <article className="shell max-w-3xl pb-24 pt-[calc(var(--header-h)+32px)]">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
      <nav aria-label="Putanja" className="eyebrow -my-3 flex flex-wrap gap-x-2">
        <Link href="/" className="link-underline inline-block py-3.5 hover:text-chalk">Početna</Link><span aria-hidden className="py-3.5">/</span>
        <Link href="/saveti" className="link-underline inline-block py-3.5 hover:text-chalk">Saveti</Link>
      </nav>
      <h1 className="display display-lg mt-8">{a.title}</h1>
      <p className="eyebrow mt-5">{SITE_NAME} · <time dateTime={a.modified}>{fmt(a.modified)}</time></p>
      {/* Direct answer first: what a searcher (or an AI answer) needs in one passage. */}
      <p className="mt-8 border-l-2 border-lime pl-5 text-[1.125rem] leading-relaxed text-chalk">{a.answer}</p>
      {a.imageAlt && (
        <figure className="mt-10">
          <Image src={a.image} alt={a.imageAlt} width={1200} height={562} sizes="(max-width: 800px) 100vw, 768px" className="h-auto w-full" />
          <figcaption className="mt-2 text-sm text-steel">{a.imageAlt}.</figcaption>
        </figure>
      )}
      {a.body.map((b, i) => <BlockView key={i} b={b} />)}
      <div className="mt-14 flex flex-wrap gap-3">
        <Link href="/prodavnica" className="btn btn-lime">Pogledaj sve dresove</Link>
        <Link href="/klubovi" className="btn btn-ghost">Klubovi 26/27</Link>
      </div>
      <nav aria-labelledby="h-more" className="mt-16 border-t border-line pt-8">
        <h2 id="h-more" className="eyebrow">Još saveta</h2>
        <ul className="mt-3">
          {others.map((x) => <li key={x.slug}><Link href={`/saveti/${x.slug}`} className="link-underline inline-block py-3 text-silver hover:text-chalk">{x.title}</Link></li>)}
        </ul>
      </nav>
    </article>
  );
}
