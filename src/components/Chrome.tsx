"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { AnimatePresence, motion } from "motion/react";
import { cartCount, useCart } from "@/lib/cart";
import { useUi } from "@/lib/ui";

/** Scroll reveals: adds .is-in to [data-reveal] elements as they enter. CSS handles the rest. */
export function RevealInit() {
  const pathname = usePathname();
  useEffect(() => {
    const els = Array.from(document.querySelectorAll<HTMLElement>("[data-reveal]:not(.is-in)"));
    if (!("IntersectionObserver" in window)) {
      els.forEach((e) => e.classList.add("is-in"));
      return;
    }
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("is-in"); io.unobserve(e.target); } }),
      { rootMargin: "0px 0px -8% 0px", threshold: 0.08 },
    );
    els.forEach((e) => io.observe(e));
    return () => io.disconnect();
  }, [pathname]);
  return null;
}

export function Toast() {
  const toast = useUi((s) => s.toast);
  return (
    <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-24 z-[80] flex justify-center px-4 lg:bottom-8">
      <AnimatePresence>
        {toast && (
          <motion.div key={toast.id} initial={{ y: 16, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 8, opacity: 0 }} transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }} className="border border-line bg-graphite px-5 py-3 text-sm">
            {toast.text}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

const TABS = [
  { href: "/", label: "Početna", icon: "M3 9.5 10 3l7 6.5V17h-4.5v-5h-5v5H3V9.5Z" },
  { href: "/prodavnica", label: "Prodavnica", icon: "M3 3h6v6H3V3Zm8 0h6v6h-6V3ZM3 11h6v6H3v-6Zm8 0h6v6h-6v-6Z" },
];

/** App-style bottom navigation on phones. Hidden on product pages, which own the bottom edge with a sticky buy bar. */
export function BottomNav() {
  const pathname = usePathname();
  const count = cartCount(useCart((s) => s.items));
  const setCart = useCart((s) => s.setOpen);
  const setSearch = useUi((s) => s.setSearch);
  if (/^\/(world-cup\/.+-(fan|player)|dres\/|mystery-dres|checkout)/.test(pathname)) return null;
  const item = "flex flex-1 flex-col items-center justify-center gap-1 text-[0.625rem] font-semibold uppercase tracking-[0.14em]";
  return (
    <nav aria-label="Brza navigacija" className="fixed inset-x-0 bottom-0 z-40 flex h-[calc(60px+env(safe-area-inset-bottom))] border-t border-line bg-ink/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md lg:hidden">
      {TABS.map((t) => {
        const active = t.href === "/" ? pathname === "/" : pathname.startsWith(t.href);
        return (
          <Link key={t.href} href={t.href} aria-current={active ? "page" : undefined} className={`${item} ${active ? "text-lime" : "text-steel"}`}>
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden><path d={t.icon} stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" /></svg>
            {t.label}
          </Link>
        );
      })}
      <button type="button" onClick={() => setSearch(true)} className={`${item} text-steel`}>
        <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden><circle cx="9" cy="9" r="6" stroke="currentColor" strokeWidth="1.3" /><path d="m13.5 13.5 4 4" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" /></svg>
        Pretraga
      </button>
      <button type="button" onClick={() => setCart(true)} className={`${item} relative text-steel`}>
        <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden><path d="M4 6.5h12l-1 10.5H5L4 6.5Zm3 0V5a3 3 0 0 1 6 0v1.5" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" /></svg>
        Korpa
        {count > 0 && <span className="absolute right-[calc(50%-22px)] top-1.5 grid h-4 min-w-4 place-items-center bg-lime px-1 text-[0.625rem] font-bold tracking-normal text-ink">{count}</span>}
      </button>
    </nav>
  );
}
