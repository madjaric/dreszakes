"use client";
import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { isStudioPhoto } from "@/lib/format";
import { useDialog } from "@/lib/use-dialog";

export type Shot = { src: string; label: string };

const bgFor = (src: string) => (isStudioPhoto(src) ? "bg-graphite" : "plate");
const fitFor = (src: string) => (isStudioPhoto(src) ? "object-contain" : "object-contain p-[6%] mix-blend-multiply");

/** Scroll a snap track to slide i (instant under reduced motion). */
function scrollToSlide(track: HTMLElement | null, i: number, smooth = true) {
  if (!track) return;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  track.scrollTo({ left: i * track.clientWidth, behavior: smooth && !reduce ? "smooth" : "auto" });
}

/** Keeps `index` in sync with the scroll position of a horizontal snap track. */
function useSnapIndex(track: React.RefObject<HTMLDivElement | null>, count: number) {
  const [index, setIndex] = useState(0);
  useEffect(() => {
    const el = track.current;
    if (!el) return;
    let raf = 0;
    const on = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => setIndex(Math.max(0, Math.min(count - 1, Math.round(el.scrollLeft / Math.max(1, el.clientWidth))))));
    };
    el.addEventListener("scroll", on, { passive: true });
    return () => { el.removeEventListener("scroll", on); cancelAnimationFrame(raf); };
  }, [track, count]);
  return index;
}

/**
 * Product gallery.
 * Phones: full-width swipe carousel (native scroll-snap, so vertical page scrolling and horizontal
 * swiping never fight), position dots and a counter; tap opens the fullscreen viewer.
 * Desktop: the same track with arrow buttons and a thumbnail rail; click opens the viewer.
 */
export default function Gallery({ shots, title, badge }: { shots: Shot[]; title: string; badge?: string | null }) {
  const track = useRef<HTMLDivElement>(null);
  const index = useSnapIndex(track, shots.length);
  const [viewer, setViewer] = useState<number | null>(null);
  const many = shots.length > 1;

  const go = (i: number) => scrollToSlide(track.current, (i + shots.length) % shots.length);

  return (
    <div>
      <div className="relative">
        <div
          ref={track}
          className="no-scrollbar flex aspect-square w-full min-w-0 snap-x snap-mandatory overflow-x-auto overscroll-x-contain"
          aria-roledescription="galerija" aria-label={`Fotografije: ${title}`}
          onKeyDown={(e) => {
            if (e.key === "ArrowRight") { e.preventDefault(); go(index + 1); }
            if (e.key === "ArrowLeft") { e.preventDefault(); go(index - 1); }
          }}
        >
          {shots.map((s, i) => (
            <button
              key={s.src} type="button" onClick={() => setViewer(i)}
              className={`relative h-full w-full shrink-0 snap-center snap-always cursor-zoom-in ${bgFor(s.src)}`}
              aria-label={`${s.label} — otvori preko celog ekrana`}
            >
              <Image
                src={s.src} alt={`${title} — ${s.label.toLowerCase()}`} fill draggable={false}
                priority={i === 0} fetchPriority={i === 0 ? "high" : "auto"} loading={i === 0 ? "eager" : "lazy"}
                sizes="(max-width: 1024px) 100vw, 55vw" quality={78}
                className={fitFor(s.src)}
              />
            </button>
          ))}
        </div>
        {badge && <span className="chip pointer-events-none absolute left-3 top-3">{badge}</span>}
        {many && (
          <>
            <span className="pointer-events-none absolute bottom-3 left-3 bg-ink/80 px-2.5 py-1.5 text-xs font-semibold tabular-nums tracking-[0.12em] backdrop-blur-sm" aria-live="polite">
              {index + 1} / {shots.length}
            </span>
            <div className="absolute bottom-3 right-3 hidden gap-1.5 md:flex">
              <button type="button" onClick={() => go(index - 1)} className="grid h-11 w-11 place-items-center bg-ink/80 backdrop-blur-sm transition-colors hover:bg-lime hover:text-ink" aria-label="Prethodna fotografija">←</button>
              <button type="button" onClick={() => go(index + 1)} className="grid h-11 w-11 place-items-center bg-ink/80 backdrop-blur-sm transition-colors hover:bg-lime hover:text-ink" aria-label="Sledeća fotografija">→</button>
            </div>
            <span className="pointer-events-none absolute bottom-3 right-3 grid h-9 w-9 place-items-center bg-ink/70 text-sm md:hidden" aria-hidden>⤢</span>
          </>
        )}
      </div>

      {many && (
        <>
          {/* Phones: position dots (tap targets 44 px tall). */}
          <div className="mt-1 flex justify-center md:hidden" aria-hidden>
            {shots.map((s, i) => (
              <button key={s.src} type="button" tabIndex={-1} onClick={() => go(i)} className="grid h-11 w-6 place-items-center">
                <span className={`block h-1.5 transition-[width,background] duration-300 ${i === index ? "w-5 bg-lime" : "w-1.5 bg-steel"}`} />
              </button>
            ))}
          </div>
          {/* Larger screens: thumbnails. */}
          <div className="no-scrollbar mt-3 hidden gap-2 overflow-x-auto md:flex">
            {shots.map((s, i) => (
              <button
                key={s.src} type="button" onClick={() => go(i)} aria-label={s.label} aria-pressed={i === index}
                className={`relative h-20 w-20 shrink-0 overflow-hidden border-2 transition-[border-color,opacity] ${bgFor(s.src)} ${i === index ? "border-lime" : "border-transparent opacity-65 hover:opacity-100"}`}
              >
                <Image src={s.src} alt="" fill sizes="80px" className={isStudioPhoto(s.src) ? "object-cover" : "object-contain p-1 mix-blend-multiply"} />
              </button>
            ))}
          </div>
        </>
      )}

      {viewer !== null && (
        <Viewer
          shots={shots} start={viewer} title={title}
          onClose={(i) => { setViewer(null); scrollToSlide(track.current, i, false); }}
        />
      )}
    </div>
  );
}

/**
 * Fullscreen viewer. Swipe (or arrows) between photos; double-tap / double-click or the zoom
 * button toggles 2.5× zoom, and while zoomed the photo pans by dragging and swiping is paused,
 * so the two gestures never compete. Escape or ✕ closes and returns to the same photo.
 */
function Viewer({ shots, start, title, onClose }: { shots: Shot[]; start: number; title: string; onClose: (i: number) => void }) {
  const root = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const index = useSnapIndex(track, shots.length);
  const [zoom, setZoom] = useState(false);
  const indexRef = useRef(start);
  indexRef.current = index;
  const close = useCallback(() => onClose(indexRef.current), [onClose]);
  useDialog(root, true, close);
  const lastTap = useRef(0);

  useEffect(() => { scrollToSlide(track.current, start, false); }, [start]);
  useEffect(() => { setZoom(false); }, [index]);

  const go = (i: number) => { setZoom(false); scrollToSlide(track.current, (i + shots.length) % shots.length); };
  const toggleZoom = (e?: React.MouseEvent) => {
    const slide = track.current?.children[index] as HTMLElement | undefined;
    const next = !zoom;
    setZoom(next);
    // Zoom towards the tapped point.
    if (next && slide && e) {
      const r = slide.getBoundingClientRect();
      const fx = (e.clientX - r.left) / r.width, fy = (e.clientY - r.top) / r.height;
      requestAnimationFrame(() => {
        const pane = slide.querySelector<HTMLElement>("[data-pane]");
        if (pane) pane.scrollTo({ left: fx * pane.scrollWidth - r.width / 2, top: fy * pane.scrollHeight - r.height / 2 });
      });
    }
  };

  return createPortal(
    <div ref={root} tabIndex={-1} role="dialog" aria-modal="true" aria-label={`${title} — fotografije`} className="fixed inset-0 z-[90] flex flex-col bg-ink outline-none"
      onKeyDown={(e) => { if (e.key === "ArrowRight") go(index + 1); if (e.key === "ArrowLeft") go(index - 1); }}>
      <div className="flex h-14 shrink-0 items-center justify-between px-2 pt-[env(safe-area-inset-top)] box-content">
        <span className="px-3 text-sm font-semibold tabular-nums" aria-live="polite">{index + 1} / {shots.length}</span>
        <div className="flex items-center">
          <button type="button" onClick={() => toggleZoom()} className="grid h-11 min-w-11 place-items-center px-3 text-sm font-semibold" aria-pressed={zoom}>{zoom ? "Umanji" : "Uvećaj"}</button>
          <button type="button" onClick={close} data-autofocus className="grid h-11 w-11 place-items-center text-xl" aria-label="Zatvori">✕</button>
        </div>
      </div>
      <div ref={track} className={`no-scrollbar flex flex-1 snap-x snap-mandatory ${zoom ? "overflow-x-hidden" : "overflow-x-auto"} overscroll-contain`}>
        {shots.map((s, i) => (
          <div key={s.src} className="relative h-full w-full shrink-0 snap-center snap-always">
            <div data-pane className={`no-scrollbar absolute inset-0 ${zoom && i === index ? "overflow-auto" : "overflow-hidden"}`}
              onClick={(e) => {
                const now = Date.now();
                if (now - lastTap.current < 320) { toggleZoom(e); lastTap.current = 0; } else lastTap.current = now;
              }}
              onDoubleClick={(e) => e.preventDefault()}>
              <div className={`relative ${zoom && i === index ? "h-[250%] w-[250%] cursor-zoom-out" : "h-full w-full cursor-zoom-in"} ${bgFor(s.src)}`}>
                <Image src={s.src} alt={`${title} — ${s.label.toLowerCase()}`} fill sizes={zoom && i === index ? "250vw" : "100vw"} quality={85} className={isStudioPhoto(s.src) ? "object-contain" : "object-contain p-[4%] mix-blend-multiply"} draggable={false} loading={Math.abs(i - start) <= 1 ? "eager" : "lazy"} />
              </div>
            </div>
          </div>
        ))}
      </div>
      <div className="flex h-16 shrink-0 items-center justify-between gap-2 px-2 pb-[env(safe-area-inset-bottom)] box-content">
        <button type="button" onClick={() => go(index - 1)} className="grid h-12 w-14 place-items-center text-xl" aria-label="Prethodna fotografija">←</button>
        <p className="text-center text-xs text-steel">{zoom ? "Prevuci za pomeranje · dupli dodir za umanjenje" : "Prevuci za sledeću · dupli dodir za uvećanje"}</p>
        <button type="button" onClick={() => go(index + 1)} className="grid h-12 w-14 place-items-center text-xl" aria-label="Sledeća fotografija">→</button>
      </div>
    </div>,
    document.body,
  );
}
