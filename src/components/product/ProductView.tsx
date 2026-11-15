"use client";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { useCart } from "@/lib/cart";
import { KIT_LABEL, VERSION_LABEL, isStudioPhoto, rsd, seasonShort, sizeRun, statusLabel } from "@/lib/format";
import type { ProductCardData, ProductImages } from "@/lib/types";
import { whatsappUrl } from "@/lib/whatsapp";
import { toCartItem } from "../ProductCard";
import { NeutralJersey } from "../JerseyVisual";
import { useSite } from "../SiteProvider";

const SLOT_LABEL: Record<string, string> = { front: "Napred", back: "Pozadi", side: "Bočno", detail: "Detalj", fabric: "Materijal" };

export type ProductViewData = ProductCardData & { description: string | null; images: ProductImages; crumbs: { name: string; href: string }[] };

export default function ProductView({ p }: { p: ProductViewData }) {
  const site = useSite();
  const add = useCart((s) => s.add);
  const reduce = useReducedMotion();
  const buyable = p.status === "active" && p.price != null && p.sizes.length > 0;
  // Imported albums carry an ordered gallery; hand-managed products use the named slots.
  const shots: { k: string; src: string; label: string }[] = p.images.gallery?.length
    ? p.images.gallery.map((src, i) => ({ k: `g${i}`, src, label: `Fotografija ${i + 1}` }))
    : (["front", "back", "side", "detail", "fabric"] as const).flatMap((k) => (p.images[k] ? [{ k, src: p.images[k]!, label: SLOT_LABEL[k] }] : []));
  const inquiry = p.status === "coming_soon" && shots.length > 0;
  const sizes = sizeRun(p.sizes);
  const spin = p.images.spin?.length ? p.images.spin : null;

  const [shot, setShot] = useState(0);
  const [mode, setMode] = useState<"photo" | "spin">("photo");
  const [frame, setFrame] = useState(0);
  const [size, setSize] = useState<string | null>(null);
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
  const dragX = useRef<number | null>(null);
  const swipeX = useRef<number | null>(null);

  // Recently viewed (local only).
  useEffect(() => {
    try {
      const key = "dzk-recent";
      const cur: string[] = JSON.parse(localStorage.getItem(key) ?? "[]");
      localStorage.setItem(key, JSON.stringify([p.slug, ...cur.filter((s) => s !== p.slug)].slice(0, 8)));
    } catch {}
  }, [p.slug]);

  // Sticky mobile bar appears once the main button scrolls away.
  useEffect(() => {
    const el = buyRef.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setStuck(!e.isIntersecting && e.boundingClientRect.top < 0), { threshold: 0 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const submit = () => {
    if (!buyable) return;
    if (!size) {
      setNeedSize(true);
      sizeRef.current?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "center" });
      return;
    }
    add(toCartItem(p, size, qty, pers && (pName.trim() || pNum) ? { name: pName.trim().toUpperCase(), number: pNum } : null));
    setAdded((n) => n + 1);
  };

  const name = p.teamName ?? p.title;
  const facts = [
    p.teamName && { k: p.leagueName && p.kitType ? "Tim" : "Tim", v: p.teamName },
    p.leagueName && { k: "Kolekcija", v: p.leagueName },
    { k: "Sezona", v: p.season },
    p.kitType && { k: "Tip dresa", v: KIT_LABEL[p.kitType] },
    p.version && { k: "Verzija", v: VERSION_LABEL[p.version] },
    p.kind === "jersey" && { k: "Veličine", v: p.sizes.length ? p.sizes.join(" · ") : "Potvrđujemo na upit" },
  ].filter(Boolean) as { k: string; v: string }[];
  const askUrl = whatsappUrl(site.whatsappNumber, `Zdravo! Zanima me: ${p.title}${askSize ? `, veličina ${askSize}` : ""}. ${p.price != null ? "Koje veličine su dostupne i koji je rok isporuke?" : "Koja je cena i rok isporuke?"}`);

  return (
    <div className="shell pb-24 pt-[calc(var(--header-h)+20px)] lg:pb-28">
      <nav aria-label="Putanja" className="eyebrow flex flex-wrap gap-x-2 gap-y-1">
        {p.crumbs.map((c, i) => (
          <span key={c.href} className="flex gap-2">
            {i > 0 && <span aria-hidden>/</span>}
            {i < p.crumbs.length - 1 ? <Link href={c.href} className="link-underline hover:text-chalk">{c.name}</Link> : <span className="text-chalk" aria-current="page">{c.name}</span>}
          </span>
        ))}
      </nav>

      <div className="mt-6 grid gap-8 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] lg:gap-14">
        {/* Gallery */}
        <div className="lg:sticky lg:top-[calc(var(--header-h)+20px)] lg:self-start">
          <div className="relative aspect-square overflow-hidden">
            {mode === "spin" && spin ? (
              <div
                className="plate absolute inset-0 cursor-ew-resize touch-pan-y select-none"
                role="img" aria-label={`${p.title} — prikaz 360°`}
                onPointerDown={(e) => { dragX.current = e.clientX; (e.target as HTMLElement).setPointerCapture(e.pointerId); }}
                onPointerMove={(e) => {
                  if (dragX.current === null) return;
                  const d = e.clientX - dragX.current;
                  if (Math.abs(d) > 9) { setFrame((f) => (f + (d > 0 ? 1 : -1) + spin.length) % spin.length); dragX.current = e.clientX; }
                }}
                onPointerUp={() => { dragX.current = null; }}
              >
                <Image src={spin[frame]} alt="" fill sizes="(max-width: 1024px) 100vw, 55vw" className="object-contain p-[6%] mix-blend-multiply" draggable={false} />
              </div>
            ) : shots.length ? (
              <motion.div
                key={shots[shot].src}
                className={`absolute inset-0 touch-pan-y ${isStudioPhoto(shots[shot].src) ? "bg-graphite" : "plate"}`}
                initial={{ opacity: 0, scale: reduce ? 1 : 1.03 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
                onPointerDown={(e) => { swipeX.current = e.clientX; }}
                onPointerUp={(e) => {
                  if (swipeX.current === null || shots.length < 2) return;
                  const d = e.clientX - swipeX.current;
                  swipeX.current = null;
                  if (Math.abs(d) > 40) setShot((s) => (s + (d < 0 ? 1 : -1) + shots.length) % shots.length);
                }}
              >
                <Image src={shots[shot].src} alt={`${p.title} — ${shots[shot].label.toLowerCase()}`} fill priority={shot === 0} sizes="(max-width: 1024px) 100vw, 55vw" className={isStudioPhoto(shots[shot].src) ? "object-cover" : "object-contain p-[6%] mix-blend-multiply"} draggable={false} />
              </motion.div>
            ) : (
              <div className="stage absolute inset-0 flex flex-col items-center justify-center" role="img" aria-label={`${p.title} — fotografija u pripremi`}>
                <NeutralJersey className="w-[52%] max-w-[340px]" />
                <p className="display display-sm mt-6">{name}</p>
                <p className="eyebrow mt-2">Sezona {seasonShort(p.season)} · fotografija u pripremi</p>
              </div>
            )}
            {p.status !== "active" && <span className="chip absolute left-4 top-4">{statusLabel({ status: p.status, image: shots[0]?.src, price: p.price })}</span>}
            {mode === "photo" && shots.length > 1 && (
              <>
                <div className="absolute bottom-4 right-4 flex gap-1.5">
                  <button type="button" onClick={() => setShot((s) => (s - 1 + shots.length) % shots.length)} className="grid h-11 w-11 place-items-center bg-ink/80 text-chalk backdrop-blur-sm transition-colors hover:bg-lime hover:text-ink" aria-label="Prethodna fotografija">←</button>
                  <button type="button" onClick={() => setShot((s) => (s + 1) % shots.length)} className="grid h-11 w-11 place-items-center bg-ink/80 text-chalk backdrop-blur-sm transition-colors hover:bg-lime hover:text-ink" aria-label="Sledeća fotografija">→</button>
                </div>
                <span className="absolute bottom-4 left-4 bg-ink/80 px-2.5 py-1.5 text-[0.6875rem] font-semibold tabular-nums tracking-[0.14em] backdrop-blur-sm" aria-live="polite">{String(shot + 1).padStart(2, "0")} / {String(shots.length).padStart(2, "0")}</span>
              </>
            )}
          </div>
          {(shots.length > 1 || spin) && (
            <div className="no-scrollbar mt-3 flex gap-2 overflow-x-auto">
              {shots.map((s, i) => (
                <button key={s.k} type="button" onClick={() => { setMode("photo"); setShot(i); }} aria-label={s.label} aria-pressed={mode === "photo" && shot === i} className={`relative h-20 w-20 shrink-0 overflow-hidden border-2 transition-[border-color,opacity] ${isStudioPhoto(s.src) ? "bg-graphite" : "plate"} ${mode === "photo" && shot === i ? "border-lime" : "border-transparent opacity-70 hover:opacity-100"}`}>
                  <Image src={s.src} alt="" fill sizes="80px" className={isStudioPhoto(s.src) ? "object-cover" : "object-contain p-1 mix-blend-multiply"} />
                </button>
              ))}
              {spin && (
                <button type="button" onClick={() => setMode("spin")} aria-pressed={mode === "spin"} className={`grid h-20 w-16 shrink-0 place-items-center border-2 bg-graphite text-[0.6875rem] font-bold tracking-[0.1em] ${mode === "spin" ? "border-lime text-lime" : "border-transparent text-silver"}`}>360°</button>
              )}
            </div>
          )}
        </div>

        {/* Purchase */}
        <div className="lg:pt-2">
          <p className="eyebrow eyebrow-lime">{[p.leagueName, `Sezona ${p.season}`].filter(Boolean).join(" · ")}</p>
          <h1 className="display display-md mt-3">{p.title}</h1>
          <div className="mt-5 flex items-baseline gap-4">
            {p.price != null && p.status !== "draft" ? (
              <span className="display text-[2.6rem] tabular-nums">{rsd(p.price)}</span>
            ) : (
              <span className="display text-[2rem] text-steel">{statusLabel({ status: p.status, image: shots[0]?.src })}</span>
            )}
            {buyable && <span className="chip chip-lime chip-dot">Dostupno za poručivanje</span>}
          </div>
          {p.description && <p className="mt-6 max-w-[58ch] text-silver">{p.description}</p>}

          {buyable ? (
            <>
              <div ref={sizeRef} className="mt-9">
                <div className="flex items-baseline justify-between">
                  <span id="size-label" className={`field-label !mb-0 ${needSize && !size ? "!text-signal" : ""}`}>{needSize && !size ? "Izaberi veličinu" : size ? `Veličina: ${size}` : "Veličina"}</span>
                  <Link href="/vodic-za-velicine" className="eyebrow link-underline hover:text-chalk">Vodič za veličine</Link>
                </div>
                <div role="radiogroup" aria-labelledby="size-label" className={`mt-3 grid gap-1.5 ${sizes.length > 6 ? "grid-cols-4 sm:grid-cols-8" : "grid-cols-6"}`}>
                  {sizes.map((s) => {
                    const ok = p.sizes.includes(s);
                    const on = size === s;
                    return (
                      <button
                        key={s} type="button" role="radio" aria-checked={on} disabled={!ok}
                        onClick={() => { setSize(s); setNeedSize(false); }}
                        aria-label={ok ? `Veličina ${s}` : `Veličina ${s} nije dostupna`}
                        className={`relative h-14 border text-sm font-bold transition-[background,color,border-color,transform] duration-200 active:scale-95 ${on ? "border-lime bg-lime text-ink" : ok ? "border-line hover:border-chalk" : "cursor-not-allowed border-line/60 text-steel/40 line-through"}`}
                      >
                        {s}
                        {on && <motion.span layoutId="size-mark" className="absolute inset-x-0 -bottom-[5px] mx-auto h-[3px] w-5 bg-lime" />}
                      </button>
                    );
                  })}
                </div>
              </div>

              {p.personalization && (
                <div className="mt-7 border-t border-line pt-6">
                  <label className="flex cursor-pointer items-center justify-between gap-4">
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

              <div ref={buyRef} className="mt-8 flex gap-2">
                <div className="flex h-[52px] items-center border border-line">
                  <button type="button" onClick={() => setQty((q) => Math.max(1, q - 1))} disabled={qty <= 1} className="h-full w-11 text-lg text-silver hover:text-chalk disabled:opacity-30" aria-label="Smanji količinu">−</button>
                  <span className="w-8 text-center font-semibold tabular-nums" aria-live="polite" aria-label={`Količina ${qty}`}>{qty}</span>
                  <button type="button" onClick={() => setQty((q) => Math.min(20, q + 1))} className="h-full w-11 text-lg text-silver hover:text-chalk" aria-label="Povećaj količinu">+</button>
                </div>
                <AddButton onClick={submit} added={added} label={`Dodaj u korpu · ${rsd((p.price ?? 0) * qty)}`} />
              </div>
            </>
          ) : (
            <div className="mt-9 border border-line bg-coal p-5">
              <p className="font-semibold">{inquiry ? (p.price != null ? "Dostupne veličine potvrđujemo na upit." : "Cena i dostupnost na upit.") : p.status === "coming_soon" ? "Ovaj dres uskoro stiže." : "Ovaj dres još nije dostupan."}</p>
              <p className="mt-1 text-sm text-steel">{inquiry ? (p.price != null ? "Pošalji nam poruku sa veličinom koja te zanima — javljamo da li je dostupna i rok isporuke." : "Pošalji nam poruku sa veličinom koja te zanima — javljamo cenu i rok isporuke.") : "Cena i dostupnost biće objavljeni ovde. Za pitanja nam piši na WhatsApp."}</p>
              {inquiry && p.sizes.length > 0 && (
                <div className="mt-4">
                  <span id="ask-size" className="field-label">{askSize ? `Veličina: ${askSize}` : "Veličina (opciono)"}</span>
                  <div role="radiogroup" aria-labelledby="ask-size" className="grid grid-cols-4 gap-1.5 sm:grid-cols-7">
                    {p.sizes.map((s) => (
                      <button key={s} type="button" role="radio" aria-checked={askSize === s} onClick={() => setAskSize(askSize === s ? null : s)} className={`h-12 border text-sm font-bold transition-colors active:scale-95 ${askSize === s ? "border-lime bg-lime text-ink" : "border-line hover:border-chalk"}`}>{s}</button>
                    ))}
                  </div>
                </div>
              )}
              <a href={askUrl} target="_blank" rel="noopener noreferrer" className={`btn mt-4 ${inquiry ? "btn-lime btn-block" : "btn-ghost"}`}>{inquiry ? (p.price != null ? "Pitaj za veličinu na WhatsApp-u" : "Pitaj za cenu na WhatsApp-u") : "Pitaj na WhatsApp-u"}</a>
            </div>
          )}

          <dl className="mt-9 divide-y divide-line border-y border-line text-[0.9375rem]">
            {facts.map((f) => (
              <div key={f.k} className="flex justify-between gap-6 py-3"><dt className="eyebrow pt-1">{f.k}</dt><dd className="text-right">{f.v}</dd></div>
            ))}
            <div className="flex justify-between gap-6 py-3"><dt className="eyebrow pt-1">Dostava</dt><dd className="text-right text-silver">{site.deliveryText}{site.freeShipping ? " · besplatna" : ""}</dd></div>
            <div className="flex justify-between gap-6 py-3"><dt className="eyebrow pt-1">Poručivanje</dt><dd className="text-right text-silver">Potvrda putem WhatsApp-a</dd></div>
          </dl>
          {buyable && site.freeMysteryAt > 0 && p.kind === "jersey" && (
            <p className="mt-4 text-sm text-steel">Na svaka {site.freeMysteryAt} dresa u korpi dobijaš <Link href="/mystery-dres" className="text-lime link-underline">Mystery Dres</Link> gratis.</p>
          )}
          <Link href="/dostava-i-narucivanje" className="eyebrow link-underline mt-4 inline-block hover:text-chalk">Dostava, zamena i reklamacije</Link>
        </div>
      </div>

      {/* Sticky mobile purchase bar */}
      {buyable && (
        <div className={`fixed inset-x-0 bottom-0 z-40 border-t border-line bg-ink/95 px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 backdrop-blur-md transition-transform duration-500 ease-[var(--ease-out-expo)] lg:hidden ${stuck ? "translate-y-0" : "translate-y-full"}`} aria-hidden={!stuck}>
          <div className="flex items-center gap-3">
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold">{name}</p>
              <p className="text-xs text-steel">{size ? `Vel. ${size}` : "Izaberi veličinu"} · {rsd((p.price ?? 0) * qty)}</p>
            </div>
            <button type="button" onClick={submit} tabIndex={stuck ? 0 : -1} className="btn btn-lime btn-sm !min-h-12 shrink-0">{size ? "Dodaj u korpu" : "Izaberi veličinu"}</button>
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
      <span aria-hidden={!ok} className={`absolute inset-0 grid place-items-center bg-chalk text-ink transition-transform duration-500 ease-[var(--ease-out-expo)] ${ok ? "translate-y-0" : "translate-y-full"}`}>Dodato u korpu ✓</span>
      <span className="sr-only" aria-live="polite">{ok ? "Dodato u korpu" : ""}</span>
    </button>
  );
}
