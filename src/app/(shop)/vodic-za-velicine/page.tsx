import Link from "next/link";
import type { Metadata } from "next";
import { getCatalog } from "@/lib/catalog";
import { ALL_SIZES } from "@/lib/format";
import { whatsappUrl } from "@/lib/whatsapp";

export const metadata: Metadata = {
  title: "Vodič za veličine",
  description: "Kako izabrati veličinu fudbalskog dresa: razlika u kroju između Fan i Player verzije i dostupne veličine.",
  alternates: { canonical: "/vodic-za-velicine" },
};

export default async function SizeGuide() {
  const { settings } = await getCatalog();
  return (
    <div className="shell max-w-4xl pb-24 pt-[calc(var(--header-h)+40px)]">
      <p className="eyebrow">Pomoć</p>
      <h1 className="display display-lg mt-3">Vodič za veličine</h1>
      <p className="mt-6 max-w-[60ch] text-[1.0625rem] text-silver">Dresovi su dostupni u veličinama {ALL_SIZES.join(", ")}. Dostupne veličine za svaki model prikazane su na stranici dresa.</p>

      <div className="mt-12 grid gap-px border border-line bg-line sm:grid-cols-2">
        <section className="bg-coal p-6">
          <h2 className="display display-sm">Fan verzija</h2>
          <p className="mt-3 text-silver">Regularni kroj, za navijanje i svakodnevno nošenje.</p>
        </section>
        <section className="bg-coal p-6">
          <h2 className="display display-sm text-lime">Player verzija</h2>
          <p className="mt-3 text-silver">Uži, atletski kroj koji prati telo.</p>
        </section>
      </div>

      <section className="mt-12 border-t border-line pt-8">
        <h2 className="display display-sm">Nisi siguran?</h2>
        <p className="mt-3 max-w-[60ch] text-silver">Pošalji nam visinu, težinu i model koji te zanima, pa ćemo ti preporučiti veličinu pre nego što poručiš.</p>
        <div className="mt-6 flex flex-wrap gap-3">
          <a href={whatsappUrl(settings.whatsappNumber, "Zdravo! Treba mi pomoć oko izbora veličine dresa.")} target="_blank" rel="noopener noreferrer" className="btn btn-lime">Pitaj na WhatsApp-u</a>
          <Link href="/prodavnica" className="btn btn-ghost">Nazad u prodavnicu</Link>
        </div>
      </section>
    </div>
  );
}
