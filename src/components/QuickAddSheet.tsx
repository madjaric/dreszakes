"use client";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useCart } from "@/lib/cart";
import { KIT_LABEL, VERSION_LABEL, rsd, sizeRange } from "@/lib/format";
import { useDialog } from "@/lib/use-dialog";
import { useUi } from "@/lib/ui";
import { Thumb } from "./JerseyVisual";
import SizePicker from "./SizePicker";
import { toCartItem } from "./ProductCard";

/** Quick add from any product card: bottom sheet on phones, centred dialog on desktop. */
export default function QuickAddSheet() {
  const p = useUi((s) => s.quick);
  const setQuick = useUi((s) => s.setQuick);
  const add = useCart((s) => s.add);
  const reduce = useReducedMotion();
  const panel = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState<string | null>(null);
  const [tried, setTried] = useState(false);
  const close = useCallback(() => setQuick(null), [setQuick]);
  useDialog(panel, !!p, close);

  useEffect(() => { setSize(p && p.sizes.length === 1 ? p.sizes[0] : null); setTried(false); }, [p]);

  const confirm = () => {
    if (!p) return;
    if (!size) { setTried(true); return; }
    add(toCartItem(p, size));
    setQuick(null);
  };

  return (
    <AnimatePresence>
      {p && (
        <div className="fixed inset-0 z-[72] flex items-end justify-center sm:items-center">
          <motion.button type="button" tabIndex={-1} aria-label="Zatvori" onClick={close} className="absolute inset-0 bg-black/70" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} />
          <motion.div
            ref={panel} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="qa-title"
            className="relative w-full max-w-[460px] border-t border-line bg-coal px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-3 outline-none sm:border"
            initial={reduce ? { opacity: 0 } : { y: "100%" }} animate={reduce ? { opacity: 1 } : { y: 0 }} exit={reduce ? { opacity: 0 } : { y: "100%" }}
            transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
          >
            <div className="mx-auto mb-3 h-1 w-10 bg-line sm:hidden" aria-hidden />
            <div className="flex gap-4">
              <span className="relative h-24 w-24 shrink-0 overflow-hidden"><Thumb src={p.image} sizes="96px" jersey="w-14" /></span>
              <div className="min-w-0 flex-1">
                <p id="qa-title" className="display text-2xl leading-none">{p.teamName ?? p.title}</p>
                <p className="mt-1.5 text-sm text-steel">{[p.kitType && KIT_LABEL[p.kitType], p.version && VERSION_LABEL[p.version], p.season].filter(Boolean).join(" · ")}</p>
                {p.price != null && <p className="mt-2 font-semibold tabular-nums">{rsd(p.price)}</p>}
              </div>
              <button type="button" onClick={close} className="-mr-2 -mt-1 grid h-11 w-11 shrink-0 place-items-center text-silver hover:text-chalk" aria-label="Zatvori">✕</button>
            </div>
            <div className="mt-5">
              <div className="mb-2.5 flex items-baseline justify-between gap-3">
                <span id="qa-size" className={`field-label !mb-0 ${tried && !size ? "!text-signal" : ""}`}>{tried && !size ? "Izaberi veličinu" : size ? `Veličina: ${size}` : `Veličina (${sizeRange(p.sizes)})`}</span>
                <Link href="/vodic-za-velicine" onClick={close} className="eyebrow link-underline py-2 hover:text-chalk">Vodič</Link>
              </div>
              <SizePicker sizes={p.sizes} value={size} onChange={(s) => { setSize(s); setTried(false); }} labelId="qa-size" invalid={tried && !size} />
            </div>
            <div className="mt-5 grid grid-cols-[auto_1fr] gap-2">
              <Link href={p.path} onClick={close} className="btn btn-ghost">Detalji</Link>
              <button type="button" onClick={confirm} data-autofocus className="btn btn-lime">{size ? `Dodaj u korpu · ${size}` : "Dodaj u korpu"}</button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
