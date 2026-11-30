"use client";
import { track } from "@/lib/analytics";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useCart } from "@/lib/cart";
import { rsd, seasonShort, sizeRange, sortSizes, statusLabel } from "@/lib/format";
import type { ProductCardData, ProductImages } from "@/lib/types";
import { whatsappUrl } from "@/lib/whatsapp";
import { toCartItem } from "../ProductCard";
import { NeutralJersey, Thumb } from "../JerseyVisual";
import { useSite } from "../SiteProvider";
import SizePicker from "../SizePicker";
import Gallery, { type Shot } from "./Gallery";

const SLOT_LABEL: Record<string, string> = { front: "Napred", back: "Pozadi", side: "Bočno", detail: "Detalj", fabric: "Materijal" };

export type VariantLink = { slug: string; path: string; label: string; price: number | null; image?: string | null; current: boolean };
export type ProductViewData = ProductCardData & {
  description: string | null;
  images: ProductImages;
  crumbs: { name: string; href: string }[];
  facts: { k: string; v: string }[];
  versions: VariantLink[];
  kits: VariantLink[];
};

export default function ProductView({ p }: { p: ProductViewData }) {
  const site = useSite();
  const add = useCart((s) => s.add);
  const buyable = p.status === "active" && p.price != null && p.sizes.length > 0;
  // Imported albums carry an ordered gallery; hand-managed products use the named slots.
  const shots: Shot[] = p.images.gallery?.length
    ? p.images.gallery.map((src, i) => ({ src, label: `Fotografija ${i + 1}` }))
    : (["front", "back", "side", "detail", "fabric"] as const).flatMap((k) => (p.images[k] ? [{ src: p.images[k]!, label: SLOT_LABEL[k] }] : []));
  const inquiry = p.status === "coming_soon" && shots.length > 0;
  const sizes = sortSizes(p.sizes);

  const [size, setSize] = useState<string | null>(sizes.length === 1 ? sizes[0] : null);
  const [qty, setQty] = useState(1);
  const [pers, setPers] = useState(false);
  const [pName, setPName] = useState("");
  const [pNum, setPNum] = useState("");
  const [needSize, setNeedSize] = useState(false);
  const [askSize, setAskSize] = useState<string | null>(null);
  const [added, setAdded] = useState(0);
  const [stuck, setStuck] = useState(false);
  const buyRef = useRef<HTMLDivElement>(null);
  const sizeRef = useRef<HTMLDivElement>(null);

  // GA4 product view (no-op unless the tag is on the page).
  useEffect(() => {
    track("view_item", { currency: "RSD", value: p.price ?? 0, items: [{ item_id: p.slug, item_name: p.title, price: p.price }] });
  }, [p.slug, p.title, p.price]);

  // Recently viewed (local only).
  useEffect(() => {
    try {
      const key = "dzk-recent";
      const cur: string[] = JSON.parse(localStorage.getItem(key) ?? "[]");
      localStorage.setItem(key, JSON.stringify([p.slug, ...cur.filter((s) => s !== p.slug)].slice(0, 8)));
    } catch {}
  }, [p.slug]);

  // Sticky phone bar appears once the main button has scrolled out of view.
  useEffect(() => {
    const el = buyRef.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setStuck(!e.isIntersecting && e.boundingClientRect.top < 0), { threshold: 0 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const focusSizes = () => {
    sizeRef.current?.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "center" });
    (sizeRef.current?.querySelector<HTMLElement>('[role="radio"]'))?.focus({ preventScroll: true });
  };
  const submit = () => {
    if (!buyable) return;
    if (!size) { setNeedSize(true); focusSizes(); return; }
    add(toCartItem(p, size, qty, pers && (pName.trim() || pNum) ? { name: pName.trim().toUpperCase(), number: pNum } : null));
    setAdded((n) => n + 1);
  };

  const name = p.teamName ?? p.title;
  const askUrl = whatsappUrl(site.whatsappNumber, `Zdravo! Zanima me: ${p.title}${askSize ? `, veličina ${askSize}` : ""}. ${p.price != null ? "Koje veličine su dostupne i koji je rok isporuke?" : "Koja je cena i rok isporuke?"}`);
  const badge = p.status !== "active" ? statusLabel({ status: p.status, image: shots[0]?.src, price: p.price }) : null;

  return (
    <div className="shell pb-28 pt-[calc(var(--header-h)+12px)] lg:pb-28 lg:pt-[calc(var(--header-h)+20px)]">
      <nav aria-label="Putanja" className="no-scrollbar -mx-[var(--gutter)] overflow-x-auto px-[var(--gutter)]">
        <ol className="flex w-max items-center text-xs font-semibold uppercase tracking-[0.12em] text-steel">
          {p.crumbs.map((c, i) => (
            <li key={c.href} className="flex items-center">
              {i > 0 && <span aria-hidden className="px-1.5">/</span>}
              {i < p.crumbs.length - 1 ? <Link href={c.href} className="inline-flex h-10 items-center hover:text-chalk">{c.name}</Link> : <span className="inline-flex h-10 items-center text-chalk" aria-current="page">{c.name}</span>}
            </li>
          ))}
        </ol>
      </nav>

      <div className="mt-2 grid grid-cols-[minmax(0,1fr)] gap-7 lg:mt-4 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] lg:gap-14">
        <div className="-mx-[var(--gutter)] min-w-0 sm:mx-0 lg:sticky lg:top-[calc(var(--header-h)+20px)] lg:self-start">
          {shots.length ? (
            <Gallery shots={shots} title={p.title} badge={badge} />
          ) : (
            <div className="stage flex aspect-square flex-col items-center justify-center px-6 text-center" role="img" aria-label={`${p.title} — fotografija u pripremi`}>
              <NeutralJersey className="w-[46%] max-w-[300px]" />
              <p className="display display-sm mt-6">{name}</p>
              <p className="mt-2 text-xs font-semibold uppercase tracking-[0.14em] text-steel">{p.kind === "mystery" ? "Dres je iznenađenje" : `Sezona ${seasonShort(p.season)}`}</p>
            </div>
          )}
        </div>

        <div className="lg:pt-1">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-lime">{[p.leagueName, `Sezona ${p.season}`].filter(Boolean).join(" · ")}</p>
          <h1 className="display mt-2 text-[clamp(2rem,5.2vw,3.6rem)] leading-[0.92]">{p.title}</h1>
          <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2">
            {p.price != null && p.status !== "draft" ? (
              <span className="display text-[2.4rem] leading-none tabular-nums">{rsd(p.price)}</span>
            ) : (
              <span className="display text-[1.8rem] leading-none text-steel">{badge}</span>
            )}
            {buyable && <span className="text-sm text-silver">Veličine {sizeRange(sizes)}</span>}
          </div>

          {p.versions.length > 1 && (
            <div className="mt-6">
              <p id="ver-label" className="field-label">Verzija</p>
              <div role="group" aria-labelledby="ver-label" className="grid grid-cols-2 gap-1.5">
                {p.versions.map((v) => (
                  <Link key={v.slug} href={v.path} replace scroll={false} aria-current={v.current ? "page" : undefined}
                    className={`flex min-h-14 flex-col justify-center border px-4 py-2 transition-colors ${v.current ? "border-chalk bg-chalk text-ink" : "border-line hover:border-chalk"}`}>
                    <span className="text-sm font-bold">{v.label}</span>
                    <span className={`text-xs tabular-nums ${v.current ? "text-ink/70" : "text-steel"}`}>{v.price != null ? rsd(v.price) : "Na upit"}</span>
                  </Link>
                ))}
              </div>
              <p className="mt-2 text-xs text-steel">Fan: regularni kroj. Player: uži, atletski kroj i lakši materijal.</p>
            </div>
          )}

          {buyable ? (
            <>
              <div ref={sizeRef} className="mt-6 scroll-mt-28">
                <div className="mb-2.5 flex items-baseline justify-between gap-3">
                  <span id="size-label" className={`field-label !mb-0 ${needSize && !size ? "!text-signal" : ""}`}>{needSize && !size ? "Izaberi veličinu" : size ? `Veličina: ${size}` : "Veličina"}</span>
                  <Link href="/vodic-za-velicine" className="inline-flex h-10 items-center text-xs font-semibold uppercase tracking-[0.12em] text-silver link-underline hover:text-chalk">Vodič za veličine</Link>
                </div>
                <SizePicker sizes={sizes} value={size} onChange={(s) => { setSize(s); setNeedSize(false); }} labelId="size-label" invalid={needSize && !size} />
              </div>

              {p.personalization && (
                <div className="mt-6 border-t border-line pt-5">
                  <label className="flex min-h-11 cursor-pointer items-center justify-between gap-4">
                    <span><span className="field-label !mb-0">Personalizacija</span><span className="mt-1 block text-sm text-steel">Ime i broj na leđima</span></span>
                    <input type="checkbox" checked={pers} onChange={(e) => setPers(e.target.checked)} className="peer sr-only" />
                    <span className="relative h-7 w-12 shrink-0 border border-line bg-coal transition-colors peer-checked:border-lime peer-checked:bg-lime peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-lime after:absolute after:left-1 after:top-1 after:h-[18px] after:w-[18px] after:bg-steel after:transition-transform peer-checked:after:translate-x-5 peer-checked:after:bg-ink" />
                  </label>
                  {pers && (
                    <div className="mt-4 grid grid-cols-[1fr_96px] gap-2">
                      <div><label htmlFor="p-name" className="field-label">Ime</label><input id="p-name" value={pName} onChange={(e) => setPName(e.target.value.slice(0, 14))} className="field uppercase" autoComplete="off" /></div>
                      <div><label htmlFor="p-num" className="field-label">Broj</label><input id="p-num" value={pNum} onChange={(e) => setPNum(e.target.value.replace(/\D/g, "").slice(0, 2))} inputMode="numeric" className="field text-center" autoComplete="off" /></div>
                    </div>
                  )}
                </div>
              )}

              <div ref={buyRef} className="mt-6 flex gap-2">
                <div className="flex h-[52px] items-center border border-line">
                  <button type="button" onClick={() => setQty((q) => Math.max(1, q - 1))} disabled={qty <= 1} className="h-full w-11 text-lg text-silver hover:text-chalk disabled:opacity-30" aria-label="Smanji količinu">−</button>
                  <span className="w-8 text-center font-semibold tabular-nums" aria-live="polite" aria-label={`Količina ${qty}`}>{qty}</span>
                  <button type="button" onClick={() => setQty((q) => Math.min(20, q + 1))} className="h-full w-11 text-lg text-silver hover:text-chalk" aria-label="Povećaj količinu">+</button>
                </div>
                <AddButton onClick={submit} added={added} label={size ? `Dodaj u korpu · ${rsd((p.price ?? 0) * qty)}` : "Izaberi veličinu"} />
              </div>
              {site.freeMysteryAt > 0 && p.kind === "jersey" && (
                <p className="mt-3 text-sm text-steel">Uz {site.freeMysteryAt} ili više dresova u porudžbini dobijaš jedan <Link href="/mystery-dres" className="text-lime link-underline">Mystery Dres</Link> gratis.</p>
              )}
            </>
          ) : (
            <div className="mt-6 border border-line bg-coal p-4 sm:p-5">
              <p className="font-semibold">{inquiry ? (p.price != null ? "Dostupne veličine za ovaj dres još nisu potvrđene." : "Cena i dostupnost na upit.") : p.status === "coming_soon" ? "Ovaj dres uskoro stiže." : "Ovaj dres još nije dostupan."}</p>
              <p className="mt-1 text-sm text-steel">{inquiry ? "Pošalji nam poruku sa veličinom koja te zanima — javljamo da li je dostupna, cenu i rok isporuke." : "Za pitanja nam piši na WhatsApp."}</p>
              {inquiry && p.sizes.length > 0 && (
                <div className="mt-4">
                  <span id="ask-size" className="field-label">{askSize ? `Veličina: ${askSize}` : "Veličina (opciono)"}</span>
                  <SizePicker sizes={p.sizes} value={askSize} onChange={setAskSize} labelId="ask-size" optional />
                </div>
              )}
              <a href={askUrl} target="_blank" rel="noopener noreferrer" onClick={() => track("whatsapp_inquiry", { item_id: p.slug, item_name: p.title })} className={`btn mt-4 ${inquiry ? "btn-lime btn-block" : "btn-ghost"}`}>Pitaj na WhatsApp-u</a>
            </div>
          )}

          {p.kits.length > 0 && (
            <div className="mt-8">
              <p className="field-label">Ostali dresovi — {name}</p>
              <ul className="no-scrollbar -mx-[var(--gutter)] flex gap-2 overflow-x-auto px-[var(--gutter)] pb-1 lg:mx-0 lg:flex-wrap lg:px-0">
                {p.kits.map((k) => (
                  <li key={k.slug} className="shrink-0">
                    <Link href={k.path} className="flex w-[124px] flex-col gap-1.5 border border-line p-1.5 transition-colors hover:border-chalk">
                      <span className="relative block aspect-square w-full overflow-hidden"><Thumb src={k.image} sizes="120px" jersey="w-12" /></span>
                      <span className="px-0.5 text-xs font-semibold leading-tight">{k.label}</span>
                      <span className="px-0.5 pb-0.5 text-xs tabular-nums text-steel">{k.price != null ? rsd(k.price) : "Na upit"}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {p.description && <p className="mt-8 max-w-[60ch] text-silver">{p.description}</p>}

          <dl className="mt-8 divide-y divide-line border-y border-line text-[0.9375rem]">
            {p.facts.map((f) => (
              <div key={f.k} className="flex justify-between gap-6 py-3"><dt className="text-steel">{f.k}</dt><dd className="text-right">{f.v}</dd></div>
            ))}
            <div className="flex justify-between gap-6 py-3"><dt className="text-steel">Dostava</dt><dd className="text-right">{site.deliveryText}{site.freeShipping ? " · besplatna" : ""}</dd></div>
            <div className="flex justify-between gap-6 py-3"><dt className="text-steel">Poručivanje</dt><dd className="text-right">Potvrda putem WhatsApp-a</dd></div>
          </dl>
          <Link href="/dostava-i-narucivanje" className="mt-2 inline-flex h-11 items-center text-sm font-semibold text-silver link-underline hover:text-chalk">Dostava, zamena i reklamacije →</Link>
        </div>
      </div>

      {/* Sticky purchase bar on phones */}
      {buyable && (
        <div className={`fixed inset-x-0 bottom-0 z-40 border-t border-line bg-ink/95 px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 backdrop-blur-md transition-transform duration-500 ease-[var(--ease-out-expo)] lg:hidden ${stuck ? "translate-y-0" : "translate-y-full"}`} aria-hidden={!stuck} inert={!stuck}>
          <div className="flex items-center gap-3">
            <button type="button" onClick={focusSizes} className="min-w-0 flex-1 text-left">
              <span className="block truncate text-sm font-semibold">{name}</span>
              <span className="block text-xs text-silver">{size ? `Vel. ${size}` : "Izaberi veličinu"} · {rsd((p.price ?? 0) * qty)}</span>
            </button>
            <button type="button" onClick={submit} className="btn btn-lime btn-sm !min-h-12 shrink-0">{size ? "Dodaj u korpu" : "Izaberi veličinu"}</button>
          </div>
        </div>
      )}
    </div>
  );
}

/** Add-to-cart with a confirmation sweep: the label rolls to "Dodato" and back. */
function AddButton({ onClick, added, label }: { onClick: () => void; added: number; label: string }) {
  const [ok, setOk] = useState(false);
  useEffect(() => {
    if (!added) return;
    setOk(true);
    const t = setTimeout(() => setOk(false), 1500);
    return () => clearTimeout(t);
  }, [added]);
  return (
    <button type="button" onClick={onClick} className="btn btn-lime relative flex-1 overflow-hidden !px-4">
      <span className={`block transition-transform duration-500 ease-[var(--ease-out-expo)] ${ok ? "-translate-y-[220%]" : ""}`}>{label}</span>
      <span aria-hidden className={`absolute inset-0 grid place-items-center bg-chalk text-ink transition-transform duration-500 ease-[var(--ease-out-expo)] ${ok ? "translate-y-0" : "translate-y-full"}`}>Dodato u korpu ✓</span>
      <span className="sr-only" aria-live="polite">{ok ? "Dodato u korpu" : ""}</span>
    </button>
  );
}
