"use client";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { rsd } from "@/lib/format";
import { centerOn, rig, touch, useHanger, type HangerItem } from "@/three/hangerStore";
import type { Quality } from "@/three/HangerScene";

const HangerCanvas = dynamic(() => import("@/three/HangerScene"), { ssr: false });

type Mode = "pending" | "webgl" | "static";
export type HeroStat = { v: string; k: string };

function resolveQuality(): Quality {
  const nav = navigator as Navigator & { deviceMemory?: number };
  const cores = nav.hardwareConcurrency ?? 4;
  const mem = nav.deviceMemory;
  const coarse = window.matchMedia("(pointer: coarse)").matches;
  const small = window.innerWidth < 768;
  let q: Quality = "high";
  if ((mem !== undefined && mem <= 4) || cores <= 4) q = "medium";
  if (coarse && small) q = mem !== undefined && mem <= 4 ? "low" : "medium";
  return q;
}

function hasWebGL() {
  try {
    const c = document.createElement("canvas");
    return !!(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    return false;
  }
}

export default function Hero({ items, stats }: { items: HangerItem[]; stats: HeroStat[] }) {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>("pending");
  const [quality, setQuality] = useState<Quality>("medium");
  const [playIntro, setPlayIntro] = useState(false);
  const [wide, setWide] = useState(false);
  const active = useHanger((s) => s.active);
  const front = useHanger((s) => s.front);
  const intro = useHanger((s) => s.intro);
  const ready = useHanger((s) => s.ready);
  const setActive = useHanger((s) => s.setActive);
  const stage = useRef<HTMLDivElement>(null);
  const drag = useRef({ down: false, last: 0, moved: 0, v: 0, t: 0 });

  // Decide after first paint; the headline and CTAs never wait for this.
  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    rig.mobile = window.matchMedia("(pointer: coarse)").matches || window.innerWidth < 768;
    const mq = window.matchMedia("(min-width: 1024px)");
    const onMq = () => setWide(mq.matches);
    onMq();
    mq.addEventListener("change", onMq);
    if (reduced || !hasWebGL()) {
      setMode("static");
    } else {
      let seen = false;
      try { seen = sessionStorage.getItem("dzk-intro") === "1"; sessionStorage.setItem("dzk-intro", "1"); } catch {}
      setQuality(resolveQuality());
      setPlayIntro(!seen);
      const start = () => setMode("webgl");
      const idle = (window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number }).requestIdleCallback;
      if (idle) idle(start, { timeout: 900 }); else setTimeout(start, 200);
    }
    return () => { mq.removeEventListener("change", onMq); setActive(null); };
  }, [setActive]);

  const open = useCallback(
    (i: number) => {
      // Touch: the first tap brings a jersey to the front, the second opens it.
      if (rig.mobile && useHanger.getState().front !== i) return centerOn(i);
      router.push(items[i].path);
    },
    [items, router],
  );

  const stepBy = (dir: 1 | -1) => {
    const n = items.length;
    centerOn((((useHanger.getState().front + dir) % n) + n) % n);
    setActive(null);
  };

  const onDown = (e: React.PointerEvent) => {
    if (mode !== "webgl") return;
    drag.current = { down: true, last: e.clientX, moved: 0, v: 0, t: performance.now() };
  };
  const onMove = (e: React.PointerEvent) => {
    const r = stage.current?.getBoundingClientRect();
    if (r && e.pointerType === "mouse") {
      rig.pointerX = ((e.clientX - r.left) / r.width) * 2 - 1;
      rig.pointerY = ((e.clientY - r.top) / r.height) * 2 - 1;
    }
    const d = drag.current;
    if (!d.down) return;
    const dx = e.clientX - d.last;
    d.moved += Math.abs(dx);
    if (d.moved > 6) {
      rig.dragging = true;
      setActive(null);
      const now = performance.now();
      d.v = (dx * rig.radPerPx) / Math.max(1, now - d.t);
      d.t = now;
      rig.targetRot += dx * rig.radPerPx;
      touch();
    }
    d.last = e.clientX;
  };
  const onUp = () => {
    const d = drag.current;
    if (!d.down) return;
    d.down = false;
    if (rig.dragging) {
      // Carry the throw, then settle on the nearest jersey so one always faces the camera.
      rig.targetRot += d.v * 220;
      const s = (Math.PI * 2) / items.length;
      rig.targetRot = Math.round(rig.targetRot / s) * s;
      touch();
      setTimeout(() => { rig.dragging = false; }, 60);
    }
  };

  const skip = () => { rig.introSkip = true; useHanger.getState().setIntro(false); };
  const index = active ?? front;
  const cur = items[index];
  const showUi = !intro && (mode === "webgl" ? ready : mode === "static");

  return (
    <section className="relative isolate flex min-h-[100svh] flex-col overflow-hidden bg-ink" aria-labelledby="hero-title">
      {/* Stage: fixed box from the first frame, so nothing shifts when the scene arrives. */}
      <div
        ref={stage}
        className={`absolute inset-x-0 top-0 h-[58svh] touch-pan-y select-none lg:inset-0 lg:h-auto ${mode === "webgl" ? "cursor-grab active:cursor-grabbing" : ""}`}
        onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}
        onPointerLeave={() => { onUp(); if (!rig.mobile) setActive(null); rig.pointerX = rig.pointerY = 0; }}
      >
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(60%_55%_at_50%_38%,#1a1e22_0%,transparent_70%)] lg:bg-[radial-gradient(48%_60%_at_66%_42%,#1a1e22_0%,transparent_70%)]" aria-hidden />
        {mode === "webgl" && (
          <div className={`absolute inset-0 transition-opacity duration-[1200ms] ${ready ? "opacity-100" : "opacity-0"}`}>
            <HangerCanvas items={items} quality={quality} playIntro={playIntro} shift={wide ? 0.2 : 0} onOpen={open} onLost={() => setMode("static")} />
          </div>
        )}
        {mode === "static" && <StaticRack items={items} />}
        {/* Legibility: the copy always sits on a dark field. */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-ink to-transparent lg:hidden" aria-hidden />
        <div className="pointer-events-none absolute inset-y-0 left-0 hidden w-[56%] bg-[linear-gradient(90deg,var(--color-ink)_0%,var(--color-ink)_38%,rgba(7,8,9,0.82)_62%,transparent_100%)] lg:block" aria-hidden />
        <div className="pointer-events-none absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-ink/80 to-transparent" aria-hidden />
      </div>

      {/* Copy: server-rendered, visible and clickable from the first frame. */}
      <div className="shell pointer-events-none relative z-10 flex flex-1 flex-col justify-end pb-[calc(88px+env(safe-area-inset-bottom))] pt-[calc(58svh+92px)] lg:justify-center lg:pb-16 lg:pt-[calc(var(--header-h)+24px)]">
        <div className="max-w-[640px] lg:max-w-[44%]">
          <p className="eyebrow eyebrow-lime mb-4 flex items-center gap-3"><span className="h-px w-8 bg-lime" aria-hidden />Sezona 2026/27</p>
          <h1 id="hero-title" className="display text-[clamp(3.1rem,7.4vw,7.6rem)]">
            <span className="block">Igra.</span>
            <span className="block">Kultura.</span>
            <span className="block text-lime">Dres.</span>
          </h1>
          <p className="mt-6 max-w-[36ch] text-[1.0625rem] text-silver">Dresovi klubova i reprezentacija, u Fan i Player verziji. Dostava širom Srbije.</p>
          <div className="pointer-events-auto mt-8 flex flex-wrap gap-3">
            <Link href="/prodavnica" className="btn btn-lime">Istraži kolekciju</Link>
            <Link href="/klubovi" className="btn btn-ghost">Klubovi 26/27</Link>
          </div>
          <dl className="mt-10 flex gap-8 border-t border-line pt-6 sm:gap-12">
            {stats.map((s) => (
              <div key={s.k}>
                <dd className="display text-[clamp(1.7rem,2.6vw,2.4rem)] tabular-nums">{s.v}</dd>
                <dt className="eyebrow mt-1">{s.k}</dt>
              </div>
            ))}
          </dl>
        </div>
      </div>

      {/* Jersey in focus + rack controls. */}
      {cur && (
        <div className={`absolute inset-x-[var(--gutter)] top-[calc(58svh-72px)] z-10 transition-opacity duration-500 lg:inset-x-auto lg:bottom-14 lg:right-[var(--gutter)] lg:top-auto lg:w-[min(380px,30vw)] ${showUi ? "opacity-100" : "pointer-events-none opacity-0"}`}>
          <div className="border border-line bg-ink/85 backdrop-blur-md">
            <div className="flex items-stretch">
              <AnimatePresence mode="wait" initial={false}>
                <motion.div key={cur.slug} className="min-w-0 flex-1 p-3.5 lg:p-5" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }} aria-live="polite">
                  <p className="eyebrow truncate">{cur.sub}</p>
                  <p className="display mt-1.5 truncate text-[1.5rem] leading-none lg:text-[2rem]">{cur.name}</p>
                  <div className="mt-3 flex items-center justify-between gap-3 lg:mt-4 lg:border-t lg:border-line lg:pt-4">
                    <span className="text-sm font-semibold tabular-nums">{cur.price != null ? rsd(cur.price) : cur.kind === "team" ? "Klupska kolekcija" : "Na upit"}</span>
                    <Link href={cur.path} className="btn btn-sm btn-lime">{cur.kind === "team" ? "Pogledaj dresove" : cur.kind === "shop" ? "Prodavnica" : "Pogledaj dres"}</Link>
                  </div>
                </motion.div>
              </AnimatePresence>
            </div>
            {mode === "webgl" && (
              <div className="flex items-center justify-between border-t border-line">
                <button type="button" onClick={() => stepBy(-1)} className="grid h-11 w-12 place-items-center text-silver transition-colors hover:bg-chalk hover:text-ink" aria-label="Prethodni dres">←</button>
                <span className="eyebrow tabular-nums" aria-hidden>{String(index + 1).padStart(2, "0")} / {String(items.length).padStart(2, "0")}</span>
                <button type="button" onClick={() => stepBy(1)} className="grid h-11 w-12 place-items-center text-silver transition-colors hover:bg-chalk hover:text-ink" aria-label="Sledeći dres">→</button>
              </div>
            )}
          </div>
          {mode === "webgl" && <p className="eyebrow mt-3 hidden text-right lg:block">Prevuci za okretanje civiluka</p>}
        </div>
      )}

      {mode === "webgl" && intro && ready && (
        <button type="button" onClick={skip} className="btn btn-dark btn-sm absolute right-[var(--gutter)] top-[calc(var(--header-h)+16px)] z-20">Preskoči uvod</button>
      )}
    </section>
  );
}

/** No WebGL / reduced motion / context loss: the same jerseys as a still, fully linked row. */
function StaticRack({ items }: { items: HangerItem[] }) {
  return (
    <div className="absolute inset-0 flex items-center lg:left-[38%]">
      <div className="absolute inset-x-0 top-[24%] h-[3px] bg-gradient-to-b from-chalk to-steel" aria-hidden />
      <ul className="no-scrollbar flex w-full snap-x gap-2 overflow-x-auto px-[var(--gutter)] pt-[4%]">
        {items.map((it) => (
          <li key={it.slug} className="w-[34vw] max-w-[190px] shrink-0 snap-center">
            <div className="mx-auto h-7 w-px bg-silver" aria-hidden />
            <Link href={it.path} className="block" aria-label={`${it.name} — ${it.sub}`}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {it.image && <img src={it.image} alt={it.name} loading="lazy" decoding="async" className="mx-auto h-[34svh] max-h-[300px] w-auto object-contain drop-shadow-[0_24px_30px_rgba(0,0,0,0.6)]" />}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
