"use client";
import Link from "next/link";
import { useCallback, useRef } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { MAX_QTY, cartCount, cartTotal, giftEarned, promoQty, useCart, type CartItem } from "@/lib/cart";
import { rsd } from "@/lib/format";
import { useDialog } from "@/lib/use-dialog";
import { useSite } from "./SiteProvider";
import { NeutralJersey, Thumb } from "./JerseyVisual";
import GiftSize from "./GiftSize";

export function NoticeLine({ i }: { i: CartItem }) {
  if (!i.notice) return null;
  const text =
    i.notice.kind === "price" ? `Cena je promenjena: bila je ${rsd(i.notice.previous)}, sada je ${rsd(i.price)}.` :
    i.notice.kind === "size" ? `Veličina ${i.size} trenutno nije dostupna. Ukloni stavku i izaberi drugu veličinu.` :
    "Ovaj dres trenutno nije dostupan za poručivanje. Ukloni ga da nastaviš.";
  return <p role="status" className={`mt-1.5 text-[0.8125rem] ${i.notice.kind === "price" ? "text-lime" : "text-signal"}`}>{text}</p>;
}

export function QtyControl({ i, compact }: { i: CartItem; compact?: boolean }) {
  const setQty = useCart((s) => s.setQty);
  const h = compact ? "h-10" : "h-11";
  return (
    <div className={`flex ${h} items-center border border-line`}>
      <button type="button" onClick={() => setQty(i.key, i.qty - 1)} disabled={i.qty <= 1} className="h-full w-11 text-lg text-silver hover:text-chalk disabled:opacity-30" aria-label={`Smanji količinu: ${i.teamName ?? i.title}`}>−</button>
      <span className="w-7 text-center text-sm font-semibold tabular-nums" aria-live="polite">{i.qty}</span>
      <button type="button" onClick={() => setQty(i.key, i.qty + 1)} disabled={i.qty >= MAX_QTY} className="h-full w-11 text-lg text-silver hover:text-chalk disabled:opacity-30" aria-label={`Povećaj količinu: ${i.teamName ?? i.title}`}>+</button>
    </div>
  );
}

export default function CartDrawer() {
  const { items, open, setOpen, remove } = useCart();
  const site = useSite();
  const reduce = useReducedMotion();
  const panel = useRef<HTMLDivElement>(null);
  const close = useCallback(() => setOpen(false), [setOpen]);
  useDialog(panel, open, close);
  const count = cartCount(items);
  const total = cartTotal(items);
  const pq = promoQty(items);
  const promoOn = site.freeMysteryAt > 0;
  const left = Math.max(0, site.freeMysteryAt - pq);
  const gift = giftEarned(items, site.freeMysteryAt);

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[70]">
          <motion.button
            type="button" tabIndex={-1} aria-label="Zatvori korpu" onClick={close}
            className="absolute inset-0 bg-black/70"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.3 }}
          />
          <motion.aside
            ref={panel} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="cart-title"
            className="absolute inset-y-0 right-0 flex w-full max-w-[460px] flex-col border-l border-line bg-coal outline-none"
            initial={reduce ? { opacity: 0 } : { x: "100%" }} animate={reduce ? { opacity: 1 } : { x: 0 }} exit={reduce ? { opacity: 0 } : { x: "100%" }}
            transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
          >
            <div className="flex h-[var(--header-h)] shrink-0 items-center justify-between border-b border-line pl-5 pr-2 pt-[env(safe-area-inset-top)] box-content">
              <h2 id="cart-title" className="display text-2xl">Korpa <span className="text-steel">({count})</span></h2>
              <button type="button" onClick={close} className="grid h-11 min-w-11 place-items-center px-3 text-[0.75rem] font-semibold uppercase tracking-[0.16em] text-silver hover:text-chalk">Zatvori</button>
            </div>

            {promoOn && items.length > 0 && (
              <div className="border-b border-line px-5 py-3.5">
                <div className="flex items-baseline justify-between gap-3 text-[0.8125rem]">
                  <span className={gift ? "font-semibold text-lime" : "text-silver"}>
                    {gift ? "Uz ovu porudžbinu dobijaš jedan Mystery Dres gratis" : `Još ${left} ${left === 1 ? "dres" : "dresa"} do gratis Mystery Dresa`}
                  </span>
                  <span className="shrink-0 text-xs font-semibold tabular-nums text-steel">{Math.min(pq, site.freeMysteryAt)}/{site.freeMysteryAt}</span>
                </div>
                <div className="mt-2.5 h-[3px] w-full bg-line">
                  <div className="h-full bg-lime transition-[width] duration-700 ease-[var(--ease-out-expo)]" style={{ width: `${Math.min(100, (pq / site.freeMysteryAt) * 100)}%` }} />
                </div>
              </div>
            )}

            {items.length === 0 ? (
              <div className="flex flex-1 flex-col items-center justify-center gap-5 px-6 text-center">
                <NeutralJersey className="w-24 opacity-50" />
                <div>
                  <p className="font-semibold">Korpa je prazna</p>
                  <p className="mt-1 text-sm text-steel">{promoOn ? `Uz ${site.freeMysteryAt} ili više dresova dobijaš jedan Mystery Dres gratis.` : "Dodaj dres iz kolekcije."}</p>
                </div>
                <Link href="/prodavnica" onClick={close} className="btn btn-lime">Pogledaj kolekciju</Link>
              </div>
            ) : (
              <>
                <ul className="flex-1 divide-y divide-line overflow-y-auto overscroll-contain px-5">
                  <AnimatePresence initial={false}>
                    {items.map((i) => (
                      <motion.li key={i.key} layout={!reduce} exit={{ opacity: 0, height: 0 }} className="flex gap-4 py-4">
                        <Link href={i.path} onClick={close} className="relative h-[100px] w-[80px] shrink-0 overflow-hidden" aria-label={i.title}>
                          <Thumb src={i.image} sizes="80px" />
                        </Link>
                        <div className="flex min-w-0 flex-1 flex-col">
                          <div className="flex items-start justify-between gap-3">
                            <Link href={i.path} onClick={close} className="display text-[1.15rem] leading-[1.02]">{i.teamName ?? i.title}</Link>
                            <span className="shrink-0 text-sm font-semibold tabular-nums">{rsd(i.price * i.qty)}</span>
                          </div>
                          <p className="mt-1 text-[0.8125rem] text-silver">{[i.kitLabel, i.versionLabel].filter(Boolean).join(" · ")}</p>
                          <p className="text-[0.8125rem] font-semibold text-chalk">Veličina {i.size}{i.qty > 1 ? <span className="font-normal text-steel"> · {i.qty} × {rsd(i.price)}</span> : null}</p>
                          {i.personalization && <p className="text-[0.8125rem] text-lime">Štampa: {[i.personalization.name, i.personalization.number].filter(Boolean).join(" ")}</p>}
                          <NoticeLine i={i} />
                          <div className="mt-auto flex items-center justify-between pt-2.5">
                            <QtyControl i={i} compact />
                            <button type="button" onClick={() => remove(i.key)} className="h-10 px-2 text-[0.75rem] font-semibold uppercase tracking-[0.14em] text-steel hover:text-chalk" aria-label={`Ukloni ${i.teamName ?? i.title}, veličina ${i.size}`}>Ukloni</button>
                          </div>
                        </div>
                      </motion.li>
                    ))}
                  </AnimatePresence>
                  {gift && <li className="py-4"><GiftSize id="cart-gift" /></li>}
                </ul>
                <div className="shrink-0 border-t border-line px-5 pb-[max(1rem,env(safe-area-inset-bottom))] pt-4">
                  <div className="flex items-baseline justify-between">
                    <span className="text-sm text-silver">Međuzbir</span>
                    <span className="display text-3xl tabular-nums">{rsd(total)}</span>
                  </div>
                  <p className="mt-0.5 text-[0.8125rem] text-steel">{site.freeShipping ? "Besplatna dostava" : "Dostava se obračunava pri potvrdi"} · {site.deliveryText}</p>
                  <Link href="/checkout" onClick={close} className="btn btn-lime btn-block mt-3.5">Nastavi na naručivanje</Link>
                </div>
              </>
            )}
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
