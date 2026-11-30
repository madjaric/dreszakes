"use client";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { cartCount, useCart } from "@/lib/cart";
import { useUi } from "@/lib/ui";
import { useDialog } from "@/lib/use-dialog";

export type NavItem = { label: string; href: string };

/** The original Dres za Keš logo (white + red, transparent PNG from the first site), never redrawn. */
export function Wordmark({ className = "h-10", alt = "", priority = false }: { className?: string; alt?: string; priority?: boolean }) {
  return <Image src="/images/logo.png" width={367} height={181} alt={alt} priority={priority} sizes="160px" className={`w-auto select-none ${className}`} draggable={false} />;
}

export default function Header({ nav }: { nav: NavItem[] }) {
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [menu, setMenu] = useState(false);
  const items = useCart((s) => s.items);
  const pulse = useCart((s) => s.pulse);
  const setCartOpen = useCart((s) => s.setOpen);
  const openSearch = useUi((s) => s.setSearch);
  const hydrated = useCart((s) => s.hydrated);
  const count = cartCount(items);
  const bar = useRef<HTMLElement>(null);
  // Open menu = modal: page behind is inert, Tab stays in the header, Escape closes, scroll locked.
  useDialog(bar, menu, () => setMenu(false));

  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 24);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);

  useEffect(() => setMenu(false), [pathname]);

  const solid = scrolled || menu || pathname !== "/";

  return (
    <header
      ref={bar}
      className={`fixed inset-x-0 top-0 z-50 h-[var(--header-h)] transition-[background,border-color] duration-500 ${
        solid ? "border-b border-line bg-ink/92 backdrop-blur-md" : "border-b border-transparent bg-transparent"
      }`}
    >
      <div className="shell flex h-full items-center gap-6">
        <Link href="/" aria-label="Dres za Keš — početna" className="flex h-11 shrink-0 items-center">
          <Wordmark priority />
        </Link>

        <nav aria-label="Glavna navigacija" className="ml-6 hidden flex-1 items-center gap-7 lg:flex">
          {nav.map((n) => {
            const active = pathname === n.href || (n.href !== "/" && pathname.startsWith(n.href));
            return (
              <Link
                key={n.href}
                href={n.href}
                aria-current={active ? "page" : undefined}
                className={`link-underline py-3.5 text-xs font-semibold uppercase tracking-[0.2em] transition-colors ${active ? "text-lime" : "text-silver hover:text-chalk"}`}
              >
                {n.label}
              </Link>
            );
          })}
        </nav>

        <div className="ml-auto flex items-center gap-1">
          <button type="button" onClick={() => openSearch(true)} className="hidden h-11 items-center gap-2 px-3 text-xs font-semibold uppercase tracking-[0.2em] text-silver transition-colors hover:text-chalk sm:flex" aria-label="Pretraga">
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden><circle cx="7" cy="7" r="5.2" stroke="currentColor" strokeWidth="1.4" /><path d="m11 11 3.5 3.5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" /></svg>
            <span className="hidden md:inline">Pretraga</span>
          </button>
          <button type="button" onClick={() => setCartOpen(true)} className="relative flex h-11 items-center gap-2 px-3 text-xs font-semibold uppercase tracking-[0.2em] text-chalk" aria-label={hydrated ? `Korpa, ${count} ${count === 1 ? "artikal" : "artikala"}` : "Korpa"}>
            <span className="hidden sm:inline">Korpa</span>
            <span key={pulse} className={`grid h-6 min-w-6 place-items-center px-1.5 text-xs font-bold tracking-normal ${count ? "bg-lime text-ink" : "border border-line text-steel"} ${pulse ? "animate-[cartPop_0.5s_var(--ease-out-expo)]" : ""}`}>
              {hydrated ? count : ""}
            </span>
          </button>
          <button type="button" onClick={() => setMenu((m) => !m)} aria-expanded={menu} aria-controls="mobile-menu" aria-label={menu ? "Zatvori meni" : "Otvori meni"} className="relative -mr-2 grid h-11 w-11 place-items-center lg:hidden">
            <span className={`absolute h-px w-5 bg-chalk transition-transform duration-300 ${menu ? "rotate-45" : "-translate-y-[4px]"}`} />
            <span className={`absolute h-px w-5 bg-chalk transition-transform duration-300 ${menu ? "-rotate-45" : "translate-y-[4px]"}`} />
          </button>
        </div>
      </div>

      <div
        id="mobile-menu"
        role={menu ? "dialog" : undefined}
        aria-modal={menu || undefined}
        aria-label="Meni"
        inert={!menu}
        className={`fixed inset-x-0 top-[var(--header-h)] bottom-0 overflow-y-auto bg-ink transition-[opacity,visibility] duration-300 lg:hidden ${menu ? "visible opacity-100" : "invisible opacity-0"}`}
      >
        <nav aria-label="Mobilna navigacija" className="shell flex flex-col pb-28 pt-6">
          {nav.map((n, i) => (
            <Link
              key={n.href}
              href={n.href}
              data-autofocus={i === 0 ? "" : undefined}
              onClick={() => setMenu(false)}
              className="display display-md flex items-baseline justify-between border-b border-line py-4 transition-transform duration-500"
              style={{ transform: menu ? "none" : "translateY(14px)", transitionDelay: `${i * 40}ms` }}
            >
              {n.label}
              <span className="eyebrow">0{i + 1}</span>
            </Link>
          ))}
        </nav>
      </div>
      <style>{`@keyframes cartPop{0%{transform:scale(1)}35%{transform:scale(1.45)}100%{transform:scale(1)}}`}</style>
    </header>
  );
}
