import type { Metadata } from "next";
import Link from "next/link";
import ConsentReset from "@/components/ConsentReset";

export const metadata: Metadata = {
  title: "Privatnost i kolačići",
  description: "Koje podatke sajt Dres za Keš koristi: korpa u tvom pregledaču, porudžbina preko WhatsApp-a i Google Analytics samo uz saglasnost.",
  alternates: { canonical: "/privatnost" },
};

/** Describes only what the site actually does; no legal claims beyond that. */
export default function Privacy() {
  const p = "mt-4 max-w-[65ch] text-[1.0625rem] leading-relaxed text-silver";
  return (
    <div className="shell max-w-3xl pb-24 pt-[calc(var(--header-h)+40px)]">
      <p className="eyebrow">Pomoć</p>
      <h1 className="display display-lg mt-3">Privatnost i kolačići</h1>
      <h2 className="display display-md mt-12">Nalog i plaćanje</h2>
      <p className={p}>Na sajtu nema korisničkog naloga i ništa se ne naplaćuje. Korpa i podaci koje uneseš u formular za naručivanje čuvaju se samo u tvom pregledaču, da ih ne bi izgubio dok ne pošalješ porudžbinu.</p>
      <h2 className="display display-md mt-12">Porudžbina preko WhatsApp-a</h2>
      <p className={p}>Kada pošalješ porudžbinu, sajt otvara WhatsApp sa pripremljenom porukom. Šta ćeš poslati odlučuješ ti; podatke iz poruke koristimo za potvrdu i isporuku porudžbine. Kako se poručuje opisano je na stranici <Link href="/dostava-i-narucivanje" className="text-chalk underline decoration-lime underline-offset-4">Dostava i naručivanje</Link>.</p>
      <h2 className="display display-md mt-12">Google Analytics</h2>
      <p className={p}>Uz tvoju saglasnost koristimo Google Analytics da vidimo koje stranice se posećuju i kako se sajt koristi (npr. pregled dresa, dodavanje u korpu, otvaranje porudžbine). Dok ne prihvatiš, analitički kolačići se ne postavljaju. Kolačiće za oglašavanje ne koristimo.</p>
      <div className="mt-6"><ConsentReset /></div>
    </div>
  );
}
