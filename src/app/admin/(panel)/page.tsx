import Link from "next/link";
import { asc } from "drizzle-orm";
import { getDb } from "@/db/client";
import { leagues, products, teams } from "@/db/schema";
import { LEAGUE_THEMES } from "@/components/collection/Collections";
import { addLeague, addTeam, move, updateLeague } from "../actions";
import { Flash } from "./ui";

export default async function AdminHome({ searchParams }: { searchParams: Promise<{ msg?: string }> }) {
  const { msg } = await searchParams;
  const db = await getDb();
  const [lg, tm, pr] = await Promise.all([
    db.select().from(leagues).orderBy(asc(leagues.sort), asc(leagues.id)),
    db.select().from(teams).orderBy(asc(teams.sort), asc(teams.id)),
    db.select({ id: products.id, teamId: products.teamId, status: products.status }).from(products),
  ]);
  const count = (teamId: number, status?: string) => pr.filter((p) => p.teamId === teamId && (!status || p.status === status)).length;
  const totals = { active: pr.filter((p) => p.status === "active").length, draft: pr.filter((p) => p.status === "draft").length, soon: pr.filter((p) => p.status === "coming_soon").length };
  const mystery = pr.find((p) => p.teamId === null);

  return (
    <>
      <Flash msg={msg} />
      <div className="flex flex-wrap items-end justify-between gap-6">
        <h1 className="display display-md">Kolekcije</h1>
        <dl className="flex gap-8 text-sm">
          <div><dd className="display text-3xl text-lime">{totals.active}</dd><dt className="eyebrow">Aktivnih</dt></div>
          <div><dd className="display text-3xl">{totals.soon}</dd><dt className="eyebrow">Uskoro</dt></div>
          <div><dd className="display text-3xl text-steel">{totals.draft}</dd><dt className="eyebrow">Draft</dt></div>
        </dl>
      </div>
      {mystery && <p className="mt-4 text-sm text-silver">Mystery Dres: <Link href={`/admin/proizvod/${mystery.id}`} className="text-lime link-underline">uredi proizvod</Link></p>}

      <div className="mt-8 space-y-6">
        {lg.map((l, li) => {
          const own = tm.filter((t) => t.leagueId === l.id);
          return (
            <section key={l.id} className="border border-line bg-coal">
              <div className="flex flex-wrap items-center gap-3 border-b border-line p-4">
                <div className="flex gap-1">
                  <form action={move}><input type="hidden" name="kind" value="league" /><input type="hidden" name="id" value={l.id} /><input type="hidden" name="dir" value="up" /><button disabled={li === 0} className="btn btn-dark btn-sm w-9 !px-0" aria-label="Pomeri gore">↑</button></form>
                  <form action={move}><input type="hidden" name="kind" value="league" /><input type="hidden" name="id" value={l.id} /><input type="hidden" name="dir" value="down" /><button disabled={li === lg.length - 1} className="btn btn-dark btn-sm w-9 !px-0" aria-label="Pomeri dole">↓</button></form>
                </div>
                <h2 className="display text-2xl">{l.name}</h2>
                <span className="chip">{l.kind === "club" ? "Klubovi" : "Reprezentacije"}</span>
                <span className="chip">{l.status}</span>
                <span className="eyebrow ml-auto">{own.length} timova</span>
              </div>

              <details className="border-b border-line">
                <summary className="eyebrow cursor-pointer px-4 py-3 hover:text-chalk">Podešavanja lige i novi klub</summary>
                <div className="grid gap-6 p-4 lg:grid-cols-2">
                  <form action={updateLeague} className="grid grid-cols-2 gap-3">
                    <input type="hidden" name="id" value={l.id} />
                    <label className="col-span-2"><span className="field-label">Naziv</span><input name="name" defaultValue={l.name} required className="field" /></label>
                    <label><span className="field-label">Država</span><input name="country" defaultValue={l.country ?? ""} className="field" /></label>
                    <label><span className="field-label">Status</span>
                      <select name="status" defaultValue={l.status} className="field"><option value="active">active</option><option value="coming_soon">coming_soon</option><option value="hidden">hidden</option></select>
                    </label>
                    <label><span className="field-label">Vizuelna tema</span>
                      <select name="theme" defaultValue={l.theme} className="field">{Object.keys(LEAGUE_THEMES).map((k) => <option key={k}>{k}</option>)}</select>
                    </label>
                    <label><span className="field-label">Podnaslov</span><input name="tagline" defaultValue={l.tagline ?? ""} className="field" /></label>
                    <button className="btn btn-ghost btn-sm col-span-2 justify-self-start">Sačuvaj ligu</button>
                  </form>
                  <form action={addTeam} className="grid grid-cols-2 gap-3 self-start">
                    <input type="hidden" name="leagueId" value={l.id} />
                    <label className="col-span-2"><span className="field-label">Novi {l.kind === "club" ? "klub" : "tim"}</span><input name="name" required placeholder="Naziv" className="field" /></label>
                    <label><span className="field-label">Sezona</span><input name="season" defaultValue={l.kind === "club" ? "2026/27" : "2026"} className="field" /></label>
                    <fieldset className="flex items-end gap-4 pb-3 text-sm">
                      {(["home", "away", "third"] as const).map((k) => <label key={k} className="flex items-center gap-1.5"><input type="checkbox" name="kits" value={k} defaultChecked className="accent-[var(--color-lime)]" />{k}</label>)}
                    </fieldset>
                    <button className="btn btn-lime btn-sm col-span-2 justify-self-start">Dodaj i pripremi draft proizvode</button>
                  </form>
                </div>
              </details>

              <ul className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {own.map((t, ti) => (
                  <li key={t.id} className="flex items-center gap-2 border-b border-r border-line px-3 py-2.5">
                    <form action={move}><input type="hidden" name="kind" value="team" /><input type="hidden" name="id" value={t.id} /><input type="hidden" name="dir" value="up" /><button disabled={ti === 0} className="px-1 text-steel hover:text-chalk disabled:opacity-20" aria-label="Pomeri ranije">↑</button></form>
                    <form action={move}><input type="hidden" name="kind" value="team" /><input type="hidden" name="id" value={t.id} /><input type="hidden" name="dir" value="down" /><button disabled={ti === own.length - 1} className="px-1 text-steel hover:text-chalk disabled:opacity-20" aria-label="Pomeri kasnije">↓</button></form>
                    <Link href={`/admin/tim/${t.id}`} className="min-w-0 flex-1 truncate font-semibold hover:text-lime">{t.name}</Link>
                    <span className="shrink-0 text-xs tabular-nums"><span className="text-lime">{count(t.id, "active")}</span><span className="text-steel"> / {count(t.id)}</span></span>
                  </li>
                ))}
              </ul>
            </section>
          );
        })}
      </div>

      <form action={addLeague} className="mt-8 flex flex-wrap items-end gap-3 border border-line bg-coal p-4">
        <label className="min-w-[220px] flex-1"><span className="field-label">Nova liga / kolekcija</span><input name="name" required className="field" /></label>
        <label className="min-w-[160px]"><span className="field-label">Država</span><input name="country" className="field" /></label>
        <button className="btn btn-ghost">Dodaj ligu</button>
      </form>
    </>
  );
}
