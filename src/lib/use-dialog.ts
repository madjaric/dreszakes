"use client";
import { useEffect, useRef, type RefObject } from "react";

const FOCUSABLE = 'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';

/**
 * Modal behaviour for drawers, sheets and overlays:
 * the rest of the page becomes inert (no focus, no screen-reader access), Tab stays inside,
 * Escape closes, page scroll is locked, and focus returns to the opener on close.
 */
export function useDialog(ref: RefObject<HTMLElement | null>, open: boolean, onClose: () => void) {
  // Latest onClose without re-running the effect (which would steal focus) on every render.
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  useEffect(() => {
    if (!open) return;
    const el = ref.current;
    if (!el) return;
    const opener = document.activeElement as HTMLElement | null;
    const outside = Array.from(document.body.children).filter((c) => !c.contains(el) && c instanceof HTMLElement) as HTMLElement[];
    const wasInert = outside.map((c) => c.inert);
    outside.forEach((c) => { c.inert = true; });
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const first = el.querySelector<HTMLElement>("[data-autofocus]") ?? el;
    // Animated dialogs may still be invisible (and so unfocusable) for a few frames: retry briefly.
    let tries = 0, timer = 0, alive = true;
    const focus = () => {
      if (!alive) return;
      first.focus({ preventScroll: true });
      if (document.activeElement !== first && tries++ < 12) timer = window.setTimeout(focus, 40);
    };
    requestAnimationFrame(focus);

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") { e.preventDefault(); closeRef.current(); return; }
      if (e.key !== "Tab") return;
      const nodes = Array.from(el.querySelectorAll<HTMLElement>(FOCUSABLE)).filter((n) => n.offsetParent !== null || n === document.activeElement);
      if (!nodes.length) { e.preventDefault(); return; }
      const a = nodes[0], b = nodes[nodes.length - 1];
      if (e.shiftKey && (document.activeElement === a || document.activeElement === el)) { e.preventDefault(); b.focus(); }
      else if (!e.shiftKey && document.activeElement === b) { e.preventDefault(); a.focus(); }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      alive = false;
      clearTimeout(timer);
      document.removeEventListener("keydown", onKey);
      outside.forEach((c, i) => { c.inert = wasInert[i]; });
      document.body.style.overflow = prevOverflow;
      if (opener && document.contains(opener)) opener.focus({ preventScroll: true });
    };
  }, [ref, open]);
}
