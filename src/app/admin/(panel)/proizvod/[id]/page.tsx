import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { getDb } from "@/db/client";
import { products, teams } from "@/db/schema";
import { productPath } from "@/lib/paths";
import { saveProduct, setImageUrl, uploadImage } from "../../../actions";
import { Flash, SizeChecks, StatusSelect } from "../../ui";

const SLOTS = [
  { k: "front", l: "Napred" },
  { k: "back", l: "Pozadi" },
  { k: "side", l: "Bočno" },
  { k: "detail", l: "Detalj" },
  { k: "fabric", l: "Materijal" },
] as const;

export default async function ProductAdmin({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ msg?: string }> }) {
  const id = Number((await params).id);
  const { msg } = await searchParams;
  const db = await getDb();
  const [p] = await db.select().from(products).where(eq(products.id, id));
  if (!p) notFound();
  const [team] = p.teamId ? await db.select().from(teams).where(eq(teams.id, p.teamId)) : [];
  const publicPath = productPath(p.kind, team?.kind ?? null, p.slug);

  return (
    <>
      <Flash msg={msg} />
      <p className="eyebrow">
        <Link href="/admin" className="link-underline hover:text-chalk">Kolekcije</Link>
        {team && <> / <Link href={`/admin/tim/${team.id}`} className="link-underline hover:text-chalk">{team.name}</Link></>}
      </p>
      <div className="mt-2 flex flex-wrap items-end justify-between gap-4">
        <h1 className="display display-md">{p.title}</h1>
        {p.status !== "draft" && <Link href={publicPath} target="_blank" className="btn btn-dark btn-sm">Vidi na sajtu ↗</Link>}
      </div>
      <p className="mt-1 text-xs text-steel">URL: {publicPath} {p.status === "draft" && "(draft nema javnu stranicu)"}</p>

      <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_1fr]">
        <form action={saveProduct} className="space-y-4 border border-line bg-coal p-5">
          <input type="hidden" name="id" value={p.id} />
          <h2 className="eyebrow">Podaci</h2>
          <label className="block"><span className="field-label">Naziv</span><input name="title" defaultValue={p.title} required className="field" /></label>
          <label className="block"><span className="field-label">Opis</span><textarea name="description" defaultValue={p.description ?? ""} rows={5} className="field" /></label>
          <div className="grid grid-cols-2 gap-3">
            <label><span className="field-label">Cena (RSD)</span><input name="price" defaultValue={p.price ?? ""} inputMode="numeric" className="field" /></label>
            <label><span className="field-label">Sezona</span><input name="season" defaultValue={p.season} className="field" /></label>
          </div>
          <div><span className="field-label">Dostupne veličine</span><SizeChecks value={p.sizes ?? []} /></div>
          <label className="block"><span className="field-label">Status</span><StatusSelect value={p.status} /></label>
          <div className="flex flex-wrap gap-5 text-sm">
            <label className="flex items-center gap-2"><input type="checkbox" name="personalization" defaultChecked={p.personalization} className="accent-[var(--color-lime)]" />Personalizacija (ime i broj)</label>
            <label className="flex items-center gap-2"><input type="checkbox" name="featured" defaultChecked={p.featured} className="accent-[var(--color-lime)]" />Izdvojeno na početnoj</label>
            <label className="flex items-center gap-2"><input type="checkbox" name="retro" defaultChecked={p.retro} className="accent-[var(--color-lime)]" />Retro</label>
          </div>
          <label className="block"><span className="field-label">SEO naslov</span><input name="seoTitle" defaultValue={p.seoTitle ?? ""} maxLength={70} className="field" /></label>
          <label className="block"><span className="field-label">SEO opis</span><textarea name="seoDescription" defaultValue={p.seoDescription ?? ""} rows={2} maxLength={170} className="field" /></label>
          <button className="btn btn-lime">Sačuvaj proizvod</button>
        </form>

        <section className="space-y-3" aria-labelledby="h-img">
          <h2 id="h-img" className="eyebrow">Fotografije — svaki slot se može zameniti ili isprazniti</h2>
          {SLOTS.map((s) => {
            const url = p.images?.[s.k] ?? "";
            return (
              <div key={s.k} className="grid grid-cols-[72px_1fr] gap-3 border border-line bg-coal p-3">
                <div className="relative h-24 w-[72px] overflow-hidden">
                  {url ? <span className="plate absolute inset-0"><Image src={url} alt="" fill sizes="72px" className="object-contain p-1 mix-blend-multiply" /></span> : <span className="stage absolute inset-0 grid place-items-center text-[0.625rem] text-steel">prazno</span>}
                </div>
                <div className="space-y-2">
                  <p className="font-semibold">{s.l}</p>
                  <form action={uploadImage} className="flex flex-wrap items-center gap-2">
                    <input type="hidden" name="id" value={p.id} /><input type="hidden" name="slot" value={s.k} />
                    <input type="file" name="file" accept="image/jpeg,image/png,image/webp,image/avif" required className="max-w-[230px] text-xs text-silver file:mr-2 file:border-0 file:bg-slate file:px-3 file:py-2 file:text-xs file:font-semibold file:text-chalk" aria-label={`Fotografija: ${s.l}`} />
                    <button className="btn btn-ghost btn-sm">Otpremi</button>
                  </form>
                  <form action={setImageUrl} className="flex gap-2">
                    <input type="hidden" name="id" value={p.id} /><input type="hidden" name="slot" value={s.k} />
                    <input name="url" defaultValue={url} placeholder="URL fotografije (prazno = ukloni)" className="field !min-h-9 !py-1 text-xs" aria-label={`URL: ${s.l}`} />
                    <button className="btn btn-dark btn-sm">OK</button>
                  </form>
                </div>
              </div>
            );
          })}
          <div className="border border-line bg-coal p-3">
            <p className="font-semibold">Prikaz 360° <span className="text-xs font-normal text-steel">({p.images?.spin?.length ?? 0} kadrova)</span></p>
            <form action={uploadImage} className="mt-2 flex flex-wrap items-center gap-2">
              <input type="hidden" name="id" value={p.id} /><input type="hidden" name="slot" value="spin" />
              <input type="file" name="file" multiple accept="image/jpeg,image/png,image/webp,image/avif" required className="max-w-[230px] text-xs text-silver file:mr-2 file:border-0 file:bg-slate file:px-3 file:py-2 file:text-xs file:font-semibold file:text-chalk" aria-label="Kadrovi za 360°" />
              <button className="btn btn-ghost btn-sm">Otpremi kadrove</button>
            </form>
            <form action={setImageUrl} className="mt-2 flex gap-2">
              <input type="hidden" name="id" value={p.id} /><input type="hidden" name="slot" value="spin" />
              <input name="url" defaultValue={(p.images?.spin ?? []).join(" ")} placeholder="URL-ovi kadrova, razdvojeni razmakom" className="field !min-h-9 !py-1 text-xs" aria-label="URL-ovi 360° kadrova" />
              <button className="btn btn-dark btn-sm">OK</button>
            </form>
          </div>
        </section>
      </div>
    </>
  );
}
