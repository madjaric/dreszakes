"use client";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { useDialog } from "@/lib/use-dialog";

type Opt = { v: string; l: string };
export type FilterOptions = { leagues: Opt[]; teams: Opt[]; confs: Opt[]; seasons: Opt[]; kits: Opt[]; versions: Opt[]; sizes: Opt[]; kinds: Opt[]; prices: Opt[] };

const SORTS: Opt[] = [
  { v: "novo", l: "Najnovije" },
  { v: "izdvojeno", l: "Izdvojeno" },
  { v: "cena-rast", l: "Cena: rastuće" },
  { v: "cena-opad", l: "Cena: opadajuće" },
];

export default function ShopFilters({ options, total }: { options: FilterOptions; total: number }) {
  const router = useRouter();
  const pathname = usePathname();
  const sp = useSearchParams();
  const [pending, start] = useTransition();
  const [sheet, setSheet] = useState(false);

  const sheetRef = useRef<HTMLDivElement>(null);
  useDialog(sheetRef, sheet, () => setSheet(false));

  const set = (key: string, value: string) => {
    const q = new URLSearchParams(sp.toString());
    if (value) q.set(key, value); else q.delete(key);
    q.delete("strana");
    if (key === "liga") q.delete("tim");
    start(() => router.replace(`${pathname}${q.toString() ? `?${q}` : ""}`, { scroll: false }));
  };
  const groups: { key: string; label: string; opts: Opt[] }[] = [
    { key: "vrsta", label: "Vrsta", opts: options.kinds },
    { key: "liga", label: "Liga", opts: options.leagues },
    { key: "tim", label: "Klub / država", opts: options.teams },
    { key: "konf", label: "Konfederacija", opts: options.confs },
    { key: "sezona", label: "Sezona", opts: options.seasons },
    { key: "tip", label: "Tip dresa", opts: options.kits },
    { key: "verzija", label: "Verzija", opts: options.versions },
    { key: "vel", label: "Veličina", opts: options.sizes },
    { key: "max", label: "Cena", opts: options.prices },
  ].filter((g) => g.opts.length > 1 || (g.opts.length === 1 && sp.get(g.key)));
  const activeKeys = groups.filter((g) => sp.get(g.key));
  const q = sp.get("q");

  const select = (g: { key: string; label: string; opts: Opt[] }, wide = false) => (
    <label key={g.key} className={`relative block ${wide ? "" : "min-w-[150px] flex-1"}`}>
      <span className="sr-only">{g.label}</span>
      <select
        value={sp.get(g.key) ?? ""} onChange={(e) => set(g.key, e.target.value)}
        className={`h-11 w-full cursor-pointer appearance-none border bg-coal pl-3 pr-8 text-[0.8125rem] font-semibold transition-colors hover:border-silver ${sp.get(g.key) ? "border-lime text-lime" : "border-line text-silver"}`}
      >
        <option value="">{g.label}</option>
        {g.opts.map((o) => <option key={o.v} value={o.v}>{o.l}</option>)}
      </select>
      <span aria-hidden className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs text-steel">▼</span>
    </label>
  );

  return (
    <div className={`mt-8 transition-opacity ${pending ? "opacity-60" : ""}`}>
      {/* Desktop: inline filter bar */}
      <div className="hidden flex-wrap gap-2 lg:flex">{groups.map((g) => select(g))}</div>

      <div className="flex items-center justify-between gap-3 border-b border-line pb-4 lg:mt-4">
        <p className="text-sm text-silver" aria-live="polite"><span className="font-semibold text-chalk">{total}</span> {total === 1 ? "dres" : "dresova"}</p>
        <div className="flex items-center gap-2">
          <button type="button" onClick={() => setSheet(true)} className="btn btn-dark btn-sm lg:hidden">
            Filteri{activeKeys.length ? ` (${activeKeys.length})` : ""}
          </button>
          <label className="relative">
            <span className="sr-only">Sortiranje</span>
            <select value={sp.get("sort") ?? "novo"} onChange={(e) => set("sort", e.target.value === "novo" ? "" : e.target.value)} className="h-10 cursor-pointer appearance-none border border-line bg-coal pl-3 pr-8 text-[0.8125rem] font-semibold text-silver hover:border-silver">
              {SORTS.map((o) => <option key={o.v} value={o.v}>{o.l}</option>)}
            </select>
            <span aria-hidden className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs text-steel">▼</span>
          </label>
        </div>
      </div>

      {(activeKeys.length > 0 || q) && (
        <div className="mt-4 flex flex-wrap items-center gap-2">
          {q && <button type="button" onClick={() => set("q", "")} className="chip chip-lime !h-8 cursor-pointer !px-3">„{q}” ✕</button>}
          {activeKeys.map((g) => (
            <button key={g.key} type="button" onClick={() => set(g.key, "")} className="chip chip-lime !h-8 cursor-pointer !px-3" aria-label={`Ukloni filter ${g.label}`}>
              {g.opts.find((o) => o.v === sp.get(g.key))?.l ?? sp.get(g.key)} ✕
            </button>
          ))}
          <button type="button" onClick={() => start(() => router.replace(pathname, { scroll: false }))} className="eyebrow link-underline ml-1 hover:text-chalk">Poništi sve</button>
        </div>
      )}

      {/* Mobile: bottom sheet */}
      <div className={`fixed inset-0 z-[65] lg:hidden ${sheet ? "" : "pointer-events-none"}`} aria-hidden={!sheet} inert={!sheet}>
        <button type="button" tabIndex={-1} aria-label="Zatvori filtere" onClick={() => setSheet(false)} className={`absolute inset-0 bg-black/70 transition-opacity duration-300 ${sheet ? "opacity-100" : "opacity-0"}`} />
        <div ref={sheetRef} tabIndex={-1} role="dialog" aria-modal="true" aria-label="Filteri" className={`absolute inset-x-0 bottom-0 max-h-[86svh] overflow-y-auto border-t border-line bg-coal px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-4 transition-transform duration-500 ease-[var(--ease-out-expo)] ${sheet ? "translate-y-0" : "translate-y-full"}`}>
          <div className="mx-auto mb-4 h-1 w-10 bg-line" aria-hidden />
          <div className="mb-4 flex items-center justify-between">
            <h2 className="display text-2xl">Filteri</h2>
            <button type="button" onClick={() => setSheet(false)} data-autofocus className="eyebrow h-11 px-3">Zatvori</button>
          </div>
          <div className="grid grid-cols-2 gap-2">{groups.map((g) => select(g, true))}</div>
          <button type="button" onClick={() => setSheet(false)} className="btn btn-lime btn-block mt-5">Prikaži {total} {total === 1 ? "dres" : "dresova"}</button>
        </div>
      </div>
    </div>
  );
}
