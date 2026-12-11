import Link from "next/link";
import type { CatalogLeague } from "@/lib/types";
import { leaguePath } from "@/lib/paths";
import { whatsappUrl } from "@/lib/whatsapp";
import type { PublicSettings } from "./SiteProvider";
import { Wordmark } from "./Header";

export default function Footer({ leagues, settings, popular = [] }: { leagues: CatalogLeague[]; settings: PublicSettings; popular?: { name: string; href: string }[] }) {
  const col = "flex flex-col text-sm text-silver";
  // 44 px tall rows: comfortable tap targets without changing the visual rhythm.
  const a = "link-underline w-fit py-3 leading-5 hover:text-chalk";
  return (
    <footer className="border-t border-line bg-coal pb-[calc(60px+env(safe-area-inset-bottom))] lg:pb-0">
      <div className="shell grid gap-12 py-16 md:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1fr_1fr]">
        <div>
          <Link href="/" aria-label="Dres za Keš — početna" className="inline-block"><Wordmark className="h-16" alt="Dres za Keš" /></Link>
          <p className="mt-5 max-w-xs text-sm text-steel">
            Fudbalski dresovi reprezentacija i klubova. Poručivanje se potvrđuje putem WhatsApp-a. {settings.deliveryText}.
          </p>
        </div>
        <nav aria-label="Kolekcije" className={col}>
          <h2 className="eyebrow mb-1">Kolekcije</h2>
          {leagues.map((l) => (
            <Link key={l.slug} href={leaguePath(l.slug)} className={a}>{l.name}</Link>
          ))}
          <Link href="/mystery-dres" className={a}>Mystery Dres</Link>
        </nav>
        {popular.length > 0 && (
          <nav aria-label="Popularni dresovi" className={col}>
            <h2 className="eyebrow mb-1">Popularni dresovi</h2>
            {popular.map((t) => (
              <Link key={t.href} href={t.href} className={a}>{t.name} dres</Link>
            ))}
          </nav>
        )}
        <nav aria-label="Kupovina" className={col}>
          <h2 className="eyebrow mb-1">Kupovina</h2>
          <Link href="/prodavnica" className={a}>Svi dresovi</Link>
          <Link href="/klubovi" className={a}>Klubovi</Link>
          <Link href="/world-cup" className={a}>Reprezentacije</Link>
          <Link href="/vodic-za-velicine" className={a}>Vodič za veličine</Link>
          <Link href="/dostava-i-narucivanje" className={a}>Dostava i naručivanje</Link>
          <Link href="/saveti" className={a}>Saveti za kupovinu</Link>
          <Link href="/privatnost" className={a}>Privatnost i kolačići</Link>
        </nav>
        <div className={col}>
          <h2 className="eyebrow mb-1">Kontakt</h2>
          <a href={whatsappUrl(settings.whatsappNumber)} target="_blank" rel="noopener noreferrer" className={a}>WhatsApp</a>
          <a href={settings.instagramUrl} target="_blank" rel="noopener noreferrer" className={a}>Instagram {settings.instagramHandle}</a>
        </div>
      </div>
      <div className="shell flex flex-wrap items-center justify-between gap-3 border-t border-line py-6 text-xs text-steel">
        <p>© {new Date().getFullYear()} Dres za Keš</p>
        <p>Dres za Keš je nezavisna prodavnica i nije povezana sa klubovima, savezima ni proizvođačima opreme.</p>
      </div>
    </footer>
  );
}
