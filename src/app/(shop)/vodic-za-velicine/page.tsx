import Link from "next/link";
import type { Metadata } from "next";
import { getCatalog } from "@/lib/catalog";
import { sizeRange, sortSizes } from "@/lib/format";
import { whatsappUrl } from "@/lib/whatsapp";

export const metadata: Metadata = {
  title: "Vodič za veličine",
  description: "Kako izabrati veličinu fudbalskog dresa: razlika u kroju između Fan i Player verzije i veličine po kolekcijama.",
  alternates: { canonical: "/vodic-za-velicine" },
};

export default async function SizeGuide() {
  const { settings, products } = await getCatalog();
  // Only sizes that are actually recorded on products; models without size data are counted, never guessed.
  const jerseys = products.filter((p) => p.kind === "jersey" && p.status !== "draft");
  const groups = new Map<string, { name: string; known: number; unknown: number; sizes: Set<string> }>();
  for (const p of jerseys) {
    const key = p.leagueSlug ?? "ostalo";
    const g = groups.get(key) ?? { name: p.leagueName ?? "Ostalo", known: 0, unknown: 0, sizes: new Set<string>() };
    if (p.status === "active" && p.sizes.length) { g.known++; p.sizes.forEach((x) => g.sizes.add(x)); } else g.unknown++;
    groups.set(key, g);
  }
  const rows = [...groups.values()].sort((a, b) => b.known - a.known || a.name.localeCompare(b.name, "sr"));
  const unknownTotal = rows.reduce((n, r) => n + r.unknown, 0);
  return (
    <div className="shell max-w-4xl pb-24 pt-[calc(var(--header-h)+40px)]">
      <p className="eyebrow">Pomoć</p>
      <h1 className="display display-lg mt-3">Vodič za veličine</h1>
      <p className="mt-6 max-w-[60ch] text-[1.0625rem] text-silver">Tačne veličine za svaki model prikazane su na stranici dresa, a u korpu se dodaje samo veličina koja postoji za taj model. Za modele bez unetih veličina (oznaka „Veličine na upit“) dostupnost proveravamo pre potvrde porudžbine.</p>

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

      <section className="mt-12" aria-labelledby="h-po-kolekciji">
        <h2 id="h-po-kolekciji" className="display display-sm">Veličine po kolekciji</h2>
        <p className="mt-3 max-w-[60ch] text-silver">Raspon veličina koje su unete za modele u katalogu.{unknownTotal > 0 && ` Za ${unknownTotal} ${unknownTotal === 1 ? "model" : "modela"} veličine još nisu unete i daju se na upit.`}</p>
        <div className="mt-6 overflow-x-auto border border-line">
          <table className="w-full min-w-[480px] text-left text-sm">
            <thead className="bg-coal text-steel">
              <tr>
                <th scope="col" className="px-4 py-3 font-semibold">Kolekcija</th>
                <th scope="col" className="px-4 py-3 font-semibold">Veličine</th>
                <th scope="col" className="px-4 py-3 text-right font-semibold">Sa veličinama</th>
                <th scope="col" className="px-4 py-3 text-right font-semibold">Na upit</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.name} className="border-t border-line">
                  <th scope="row" className="px-4 py-3 font-semibold">{r.name}</th>
                  <td className="px-4 py-3 text-silver">{r.sizes.size ? <span title={sortSizes([...r.sizes]).join(", ")}>{sizeRange([...r.sizes])}</span> : "Na upit"}</td>
                  <td className="px-4 py-3 text-right tabular-nums">{r.known}</td>
                  <td className="px-4 py-3 text-right tabular-nums text-silver">{r.unknown}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-sm text-steel">Mere (širina i dužina dresa) nisu objavljene za ove modele, pa ih ovde ne navodimo. Za preporuku veličine piši nam.</p>
      </section>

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
