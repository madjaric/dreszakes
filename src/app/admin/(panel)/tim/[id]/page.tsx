import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { asc, eq } from "drizzle-orm";
import { getDb } from "@/db/client";
import { leagues, products, teams } from "@/db/schema";
import { addProduct, bulkTeam, deleteDraft, saveProductRow, updateTeam } from "../../../actions";
import { Flash, SizeChecks, StatusSelect } from "../../ui";

const KIT: Record<string, string> = { home: "Domaći", away: "Gostujući", third: "Treći" };

export default async function TeamAdmin({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ msg?: string }> }) {
  const id = Number((await params).id);
  const { msg } = await searchParams;
  const db = await getDb();
  const [team] = await db.select().from(teams).where(eq(teams.id, id));
  if (!team) notFound();
  const [league] = team.leagueId ? await db.select().from(leagues).where(eq(leagues.id, team.leagueId)) : [];
  const list = await db.select().from(products).where(eq(products.teamId, id)).orderBy(asc(products.sort), asc(products.id));
  const self = `/admin/tim/${id}`;

  return (
    <>
      <Flash msg={msg} />
      <p className="eyebrow"><Link href="/admin" className="link-underline hover:text-chalk">Kolekcije</Link> / {league?.name}</p>
      <div className="mt-2 flex flex-wrap items-end justify-between gap-4">
        <h1 className="display display-md">{team.name}</h1>
        <form action={updateTeam} className="flex items-end gap-2">
          <input type="hidden" name="id" value={team.id} />
          <label><span className="field-label">Naziv</span><input name="name" defaultValue={team.name} required className="field !min-h-10 !py-1.5" /></label>
          <label><span className="field-label">Vidljivost</span><select name="status" defaultValue={team.status} className="field !min-h-10 !py-1.5"><option value="active">Vidljiv</option><option value="hidden">Sakriven</option></select></label>
          <button className="btn btn-ghost btn-sm">Sačuvaj</button>
        </form>
      </div>

      <section className="mt-8 border border-line bg-coal p-4" aria-labelledby="bulk">
        <h2 id="bulk" className="eyebrow mb-3">Primeni na sve proizvode tima (npr. aktivacija draftova)</h2>
        <form action={bulkTeam} className="flex flex-wrap items-end gap-3">
          <input type="hidden" name="teamId" value={team.id} />
          <label><span className="field-label">Verzija</span><select name="version" className="field !min-h-10 !py-1.5 text-sm"><option value="">Sve</option><option value="fan">Fan</option><option value="player">Player</option></select></label>
          <label><span className="field-label">Cena (RSD)</span><input name="price" inputMode="numeric" className="field !min-h-10 w-32 !py-1.5" /></label>
          <div><span className="field-label">Veličine</span><SizeChecks value={[]} /></div>
          <label className="min-w-[240px]"><span className="field-label">Status</span><StatusSelect value="draft" /></label>
          <label className="flex h-10 items-center gap-2 text-sm"><input type="checkbox" name="personalization" className="accent-[var(--color-lime)]" />Personalizacija</label>
          <button className="btn btn-lime btn-sm">Primeni</button>
        </form>
      </section>

      <div className="mt-8 space-y-2">
        {list.map((p) => (
          <div key={p.id} className="grid items-center gap-3 border border-line bg-coal p-3 lg:grid-cols-[64px_1fr_auto]">
            <Link href={`/admin/proizvod/${p.id}`} className="relative block h-20 w-16 overflow-hidden" aria-label={`Uredi ${p.title}`}>
              {p.images?.front ? <span className="plate absolute inset-0"><Image src={p.images.front} alt="" fill sizes="64px" className="object-contain p-1 mix-blend-multiply" /></span> : <span className="stage absolute inset-0 grid place-items-center text-[0.625rem] text-steel">bez foto</span>}
            </Link>
            <form action={saveProductRow} className="flex flex-wrap items-end gap-3">
              <input type="hidden" name="id" value={p.id} />
              <input type="hidden" name="_back" value={self} />
              <div className="min-w-[150px]">
                <p className="font-semibold">{KIT[p.kitType ?? ""] ?? "—"} · {p.version ?? "—"}</p>
                <p className="text-xs text-steel">{p.season}{p.retro ? " · retro" : ""} · <span className={p.status === "active" ? "text-lime" : ""}>{p.status}</span></p>
              </div>
              <label><span className="field-label">Cena</span><input name="price" defaultValue={p.price ?? ""} inputMode="numeric" className="field !min-h-10 w-28 !py-1.5" /></label>
              <div><span className="field-label">Veličine</span><SizeChecks value={p.sizes ?? []} /></div>
              <label className="min-w-[220px]"><span className="field-label">Status</span><StatusSelect value={p.status} /></label>
              <label className="flex h-10 items-center gap-2 text-sm"><input type="checkbox" name="personalization" defaultChecked={p.personalization} className="accent-[var(--color-lime)]" />Štampa</label>
              <button className="btn btn-ghost btn-sm">Sačuvaj</button>
            </form>
            <div className="flex gap-2 lg:flex-col">
              <Link href={`/admin/proizvod/${p.id}`} className="btn btn-dark btn-sm">Fotografije i opis</Link>
              {p.status === "draft" && (
                <form action={deleteDraft}><input type="hidden" name="id" value={p.id} /><input type="hidden" name="_back" value={self} /><button className="eyebrow h-8 px-2 hover:text-signal">Obriši draft</button></form>
              )}
            </div>
          </div>
        ))}
      </div>

      <form action={addProduct} className="mt-8 flex flex-wrap items-end gap-3 border border-line bg-coal p-4">
        <input type="hidden" name="teamId" value={team.id} />
        <label><span className="field-label">Novi proizvod: tip</span><select name="kit" className="field !min-h-10 !py-1.5 text-sm"><option value="home">Domaći</option><option value="away">Gostujući</option><option value="third">Treći</option></select></label>
        <label><span className="field-label">Verzija</span><select name="version" className="field !min-h-10 !py-1.5 text-sm"><option value="fan">Fan</option><option value="player">Player</option></select></label>
        <label><span className="field-label">Sezona</span><input name="season" defaultValue={team.kind === "club" ? "2026/27" : "2026"} className="field !min-h-10 w-28 !py-1.5" /></label>
        <label className="flex h-10 items-center gap-2 text-sm"><input type="checkbox" name="retro" className="accent-[var(--color-lime)]" />Retro</label>
        <button className="btn btn-ghost btn-sm">Dodaj kao draft</button>
      </form>
    </>
  );
}
