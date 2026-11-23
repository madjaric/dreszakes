import Link from "next/link";
import type { Metadata } from "next";
import { getCatalog } from "@/lib/catalog";
import { whatsappUrl } from "@/lib/whatsapp";

export const metadata: Metadata = {
  title: "Dostava i naručivanje",
  description: "Kako poručiti dres, koliko traje dostava i kako nas kontaktirati u vezi sa zamenom ili reklamacijom.",
  alternates: { canonical: "/dostava-i-narucivanje" },
};

export default async function Delivery() {
  const { settings: s } = await getCatalog();
  const rows = [
    { k: "Naručivanje", v: "Izaberi dres, veličinu i opcije, dodaj u korpu i popuni podatke za dostavu. Porudžbina se šalje kao WhatsApp poruka i važi kada je potvrdimo u razgovoru." },
    { k: "Rok isporuke", v: `${s.deliveryText}, na teritoriji Srbije.` },
    { k: "Cena dostave", v: s.freeShipping ? "Dostava je besplatna za sve porudžbine." : "Cenu dostave potvrđujemo pri potvrdi porudžbine." },
    ...(s.freeMysteryAt > 0 ? [{ k: "Akcija", v: `Uz porudžbinu od ${s.freeMysteryAt} ili više dresova dobijaš jedan Mystery Dres gratis. Veličinu gratis dresa biraš u korpi.` }] : []),
    { k: "Plaćanje", v: "Na sajtu se ništa ne naplaćuje. Način plaćanja dogovaramo pri potvrdi porudžbine." },
    { k: "Zamena i reklamacije", v: "Za zamenu veličine ili reklamaciju javi nam se putem WhatsApp-a." },
  ];
  return (
    <div className="shell max-w-4xl pb-24 pt-[calc(var(--header-h)+40px)]">
      <p className="eyebrow">Pomoć</p>
      <h1 className="display display-lg mt-3">Dostava i naručivanje</h1>
      <dl className="mt-12 divide-y divide-line border-y border-line">
        {rows.map((r) => (
          <div key={r.k} className="grid gap-2 py-6 sm:grid-cols-[220px_1fr] sm:gap-8">
            <dt className="display text-xl">{r.k}</dt>
            <dd className="text-silver">{r.v}</dd>
          </div>
        ))}
      </dl>
      <div className="mt-10 flex flex-wrap gap-3">
        <a href={whatsappUrl(s.whatsappNumber)} target="_blank" rel="noopener noreferrer" className="btn btn-lime">Kontakt putem WhatsApp-a</a>
        <Link href="/prodavnica" className="btn btn-ghost">Nazad u prodavnicu</Link>
      </div>
    </div>
  );
}
