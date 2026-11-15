"use client";
import Link from "next/link";
import { useEffect, useRef } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { cartCount, cartTotal, promoQty, useCart } from "@/lib/cart";
import { rsd } from "@/lib/format";
import { useSite } from "./SiteProvider";
import { NeutralJersey, Thumb } from "./JerseyVisual";

export default function CartDrawer() {
  const { items, open, setOpen, setQty, remove } = useCart();
  const site = useSite();
  const reduce = useReducedMotion();
  const panel = useRef<HTMLDivElement>(null);
  const count = cartCount(items);
  const total = cartTotal(items);
  const pq = promoQty(items);
  const promoOn = site.freeMysteryAt > 0;
  const left = Math.max(0, site.freeMysteryAt - pq);

  useEffect(() => {
    if (!open) return;
    const prev = document.activeElement as HTMLElement | null;
    panel.current?.focus();
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
      prev?.focus?.();
    };
  }, [open, setOpen]);

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[70]">
          <motion.button
            type="button" aria-label="Zatvori korpu" onClick={() => setOpen(false)}
            className="absolute inset-0 bg-black/70"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.3 }}
          />
          <motion.aside
            ref={panel} tabIndex={-1} role="dialog" aria-modal="true" aria-label="Korpa"
            className="absolute inset-y-0 right-0 flex w-full max-w-[460px] flex-col border-l border-line bg-coal outline-none"
            initial={reduce ? { opacity: 0 } : { x: "100%" }} animate={reduce ? { opacity: 1 } : { x: 0 }} exit={reduce ? { opacity: 0 } : { x: "100%" }}
            transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
          >
            <div className="flex h-[var(--header-h)] shrink-0 items-center justify-between border-b border-line px-6">
              <h2 className="display text-2xl">Korpa <span className="text-steel">({count})</span></h2>
              <button type="button" onClick={() => setOpen(false)} className="eyebrow -mr-2 h-11 px-2 hover:text-chalk">Zatvori</button>
            </div>

            {promoOn && (
              <div className="border-b border-line px-6 py-4">
                <div className="flex items-baseline justify-between gap-3 text-[0.8125rem]">
                  <span className={left === 0 ? "font-semibold text-lime" : "text-silver"}>
                    {left === 0 ? "Mystery Dres ide gratis uz ovu porudžbinu" : `Još ${left} ${left === 1 ? "dres" : "dresa"} do gratis Mystery Dresa`}
                  </span>
                  <span className="eyebrow shrink-0">{Math.min(pq, site.freeMysteryAt)}/{site.freeMysteryAt}</span>
                </div>
                <div className="mt-2.5 h-px w-full bg-line">
                  <div className="h-px bg-lime transition-[width] duration-700 ease-[var(--ease-out-expo)]" style={{ width: `${Math.min(100, (pq / site.freeMysteryAt) * 100)}%` }} />
                </div>
              </div>
            )}

            {items.length === 0 ? (
              <div className="flex flex-1 flex-col items-center justify-center gap-6 px-6 text-center">
                <NeutralJersey className="w-28 opacity-50" />
                <p className="text-silver">Korpa je prazna.</p>
                <Link href="/prodavnica" onClick={() => setOpen(false)} className="btn btn-ghost">Pogledaj kolekciju</Link>
              </div>
            ) : (
              <>
                <ul className="flex-1 divide-y divide-line overflow-y-auto overscroll-contain px-6">
                  <AnimatePresence initial={false}>
                    {items.map((i) => (
                      <motion.li key={i.key} layout={!reduce} exit={{ opacity: 0, height: 0 }} className="flex gap-4 py-5">
                        <Link href={i.path} onClick={() => setOpen(false)} className="relative h-[104px] w-[84px] shrink-0 overflow-hidden">
                          <Thumb src={i.image} />
                        </Link>
                        <div className="flex min-w-0 flex-1 flex-col">
                          <div className="flex items-start justify-between gap-3">
                            <Link href={i.path} onClick={() => setOpen(false)} className="display text-[1.15rem] leading-[1.02]">{i.teamName ?? i.title}</Link>
                            <span className="shrink-0 text-sm font-semibold tabular-nums">{rsd(i.price * i.qty)}</span>
                          </div>
                          <p className="mt-1 text-[0.8125rem] text-steel">
                            {[i.kitLabel, i.versionLabel, `Vel. ${i.size}`].filter(Boolean).join(" · ")}
                          </p>
                          {i.personalization && (
                            <p className="mt-0.5 text-[0.8125rem] text-lime">Štampa: {i.personalization.name} {i.personalization.number}</p>
                          )}
                          <div className="mt-auto flex items-center justify-between pt-3">
                            <div className="flex h-9 items-center border border-line">
                              <button type="button" onClick={() => setQty(i.key, i.qty - 1)} disabled={i.qty <= 1} className="h-full w-9 text-silver hover:text-chalk disabled:opacity-30" aria-label="Smanji količinu">−</button>
                              <span className="w-7 text-center text-sm tabular-nums" aria-live="polite">{i.qty}</span>
                              <button type="button" onClick={() => setQty(i.key, i.qty + 1)} className="h-full w-9 text-silver hover:text-chalk" aria-label="Povećaj količinu">+</button>
                            </div>
                            <button type="button" onClick={() => remove(i.key)} className="eyebrow link-underline hover:text-chalk">Ukloni</button>
                          </div>
                        </div>
                      </motion.li>
                    ))}
                  </AnimatePresence>
                </ul>
                <div className="shrink-0 border-t border-line px-6 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-5">
                  <div className="flex items-baseline justify-between">
                    <span className="eyebrow">Međuzbir</span>
                    <span className="display text-3xl tabular-nums">{rsd(total)}</span>
                  </div>
                  <p className="mt-1 text-[0.8125rem] text-steel">
                    {site.freeShipping ? "Besplatna dostava" : "Dostava se obračunava pri potvrdi"} · {site.deliveryText}
                  </p>
                  <Link href="/checkout" onClick={() => setOpen(false)} className="btn btn-lime btn-block mt-4">Nastavi na naručivanje</Link>
                </div>
              </>
            )}
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
