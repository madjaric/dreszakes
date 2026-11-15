import { eq } from "drizzle-orm";
import { getDb } from "@/db/client";
import { settings } from "@/db/schema";
import { DEFAULT_SETTINGS, type SiteSettings } from "@/db/seed";
import { saveSettings } from "../../actions";
import { Flash } from "../ui";

export default async function SettingsAdmin({ searchParams }: { searchParams: Promise<{ msg?: string }> }) {
  const { msg } = await searchParams;
  const db = await getDb();
  const [row] = await db.select().from(settings).where(eq(settings.key, "site"));
  const s: SiteSettings = { ...DEFAULT_SETTINGS, ...((row?.value as Partial<SiteSettings>) ?? {}) };
  return (
    <>
      <Flash msg={msg} />
      <h1 className="display display-md">Podešavanja</h1>
      <form action={saveSettings} className="mt-8 max-w-2xl space-y-4 border border-line bg-coal p-5">
        <label className="block"><span className="field-label">WhatsApp broj (međunarodni format, samo cifre)</span><input name="whatsappNumber" defaultValue={s.whatsappNumber} required inputMode="numeric" className="field" /></label>
        <label className="block"><span className="field-label">Tekst o dostavi</span><input name="deliveryText" defaultValue={s.deliveryText} className="field" /></label>
        <div className="grid grid-cols-2 gap-3">
          <label><span className="field-label">Instagram URL</span><input name="instagramUrl" defaultValue={s.instagramUrl} className="field" /></label>
          <label><span className="field-label">Instagram nalog</span><input name="instagramHandle" defaultValue={s.instagramHandle} className="field" /></label>
        </div>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="freeShipping" defaultChecked={s.freeShipping} className="accent-[var(--color-lime)]" />Besplatna dostava na sve porudžbine</label>
        <label className="block"><span className="field-label">Gratis Mystery Dres na N dresova (0 = isključeno)</span><input name="freeMysteryAt" type="number" min={0} max={20} defaultValue={s.freeMysteryAt} className="field w-32" /></label>
        <label className="block"><span className="field-label">Timovi na 3D šini početne strane (slug-ovi, redom)</span><textarea name="hangerTeams" defaultValue={s.hangerTeams.join(", ")} rows={2} className="field" /></label>
        <p className="text-xs text-steel">Na šini se prikazuju samo timovi koji imaju aktivan proizvod. Slug tima je deo adrese, npr. <code>argentina</code> ili <code>real-madrid</code>.</p>
        <button className="btn btn-lime">Sačuvaj</button>
      </form>
    </>
  );
}
