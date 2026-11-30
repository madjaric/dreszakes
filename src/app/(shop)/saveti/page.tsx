import Link from "next/link";
import type { Metadata } from "next";
import { ARTICLES } from "@/lib/saveti";
import { abs } from "@/lib/paths";
import { openGraph } from "@/lib/og";

const title = "Saveti za kupovinu fudbalskih dresova";
const description = "Fan ili Player verzija, kako održavati dres i kako izabrati dres za poklon — praktični saveti pre kupovine fudbalskog dresa.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/saveti" },
  openGraph: openGraph(title, description, "/saveti"),
};

export default function SavetiPage() {
  const ld = {
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "CollectionPage", name: title, description, url: abs("/saveti"), isPartOf: { "@id": abs("/#website") } },
      { "@type": "ItemList", itemListElement: ARTICLES.map((a, i) => ({ "@type": "ListItem", position: i + 1, name: a.title, url: abs(`/saveti/${a.slug}`) })) },
    ],
  };
  return (
    <div className="shell max-w-4xl pb-24 pt-[calc(var(--header-h)+40px)]">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
      <p className="eyebrow">Pomoć</p>
      <h1 className="display display-lg mt-3">Saveti za kupovinu dresa</h1>
      <p className="mt-6 max-w-[60ch] text-[1.0625rem] text-silver">Kratki, praktični vodiči za pitanja koja dobijamo najčešće: koju verziju dresa izabrati, kako ga održavati i kako izabrati dres za poklon.</p>
      <ul className="mt-12 divide-y divide-line border-y border-line">
        {ARTICLES.map((a) => (
          <li key={a.slug}>
            <Link href={`/saveti/${a.slug}`} className="group block py-7">
              <h2 className="display text-[1.6rem] leading-tight group-hover:text-lime">{a.title}</h2>
              <p className="mt-2 max-w-[65ch] text-silver">{a.description}</p>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
