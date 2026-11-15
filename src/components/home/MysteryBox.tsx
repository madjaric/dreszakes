"use client";
import { useRef, useState } from "react";
import { NeutralJersey } from "../JerseyVisual";

/**
 * Mystery box: a real CSS-3D object (six faces + hinged lid) that tilts toward the cursor,
 * opens on interaction, spills light and raises an unbranded jersey silhouette.
 * No product is "revealed" — what arrives is genuinely unknown until delivery.
 */
export default function MysteryBox() {
  const wrap = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);

  const onMove = (e: React.PointerEvent) => {
    const el = wrap.current;
    if (!el || e.pointerType !== "mouse") return;
    const r = el.getBoundingClientRect();
    el.style.setProperty("--ry", `${((e.clientX - r.left) / r.width - 0.5) * 34 - 24}deg`);
    el.style.setProperty("--rx", `${-((e.clientY - r.top) / r.height - 0.5) * 18 - 16}deg`);
  };
  const reset = () => {
    wrap.current?.style.setProperty("--ry", "-24deg");
    wrap.current?.style.setProperty("--rx", "-16deg");
  };

  return (
    <div ref={wrap} className={`mbox ${open ? "is-open" : ""}`} onPointerMove={onMove} onPointerLeave={reset}>
      <button type="button" className="mbox-hit" onClick={() => setOpen((o) => !o)} aria-pressed={open} aria-label={open ? "Zatvori kutiju" : "Otvori Mystery kutiju"}>
        <div className="mbox-scene" aria-hidden>
          <div className="mbox-glow" />
          <div className="mbox-cube">
            <div className="mbox-jersey"><NeutralJersey className="h-full w-full" /></div>
            <div className="mbox-face mbox-front"><span className="display">?</span></div>
            <div className="mbox-face mbox-back" />
            <div className="mbox-face mbox-left" />
            <div className="mbox-face mbox-right"><span className="eyebrow">Mystery Dres</span></div>
            <div className="mbox-face mbox-bottom" />
            <div className="mbox-inner" />
            <div className="mbox-lid"><div className="mbox-face mbox-lid-top" /><div className="mbox-lid-lip" /></div>
          </div>
          <div className="mbox-shadow" />
        </div>
      </button>
      <p className="eyebrow mt-2 text-center">{open ? "Dres ostaje iznenađenje do isporuke" : "Klikni na kutiju"}</p>
      <style>{`
        .mbox{--s:clamp(190px,26vw,320px);--rx:-16deg;--ry:-24deg;position:relative}
        .mbox-hit{display:block;width:100%;cursor:pointer;-webkit-tap-highlight-color:transparent}
        .mbox-scene{position:relative;height:calc(var(--s)*1.9);perspective:1400px;display:grid;place-items:center}
        .mbox-cube{position:relative;width:var(--s);height:var(--s);transform-style:preserve-3d;transform:translateY(18%) rotateX(var(--rx)) rotateY(var(--ry));transition:transform .9s cubic-bezier(.16,1,.3,1);animation:mboxFloat 7s ease-in-out infinite}
        .mbox-face{position:absolute;inset:0;display:grid;place-items:center;background:linear-gradient(160deg,#23282d,#101214 70%);border:1px solid #3a4148;backface-visibility:hidden}
        .mbox-front{transform:translateZ(calc(var(--s)/2))}
        .mbox-front .display{font-size:calc(var(--s)*.62);color:var(--color-lime);line-height:1}
        .mbox-back{transform:rotateY(180deg) translateZ(calc(var(--s)/2))}
        .mbox-left{transform:rotateY(-90deg) translateZ(calc(var(--s)/2))}
        .mbox-right{transform:rotateY(90deg) translateZ(calc(var(--s)/2));background:linear-gradient(200deg,#1b1f23,#0b0c0e 75%)}
        .mbox-bottom{transform:rotateX(-90deg) translateZ(calc(var(--s)/2));background:#050607}
        .mbox-inner{position:absolute;inset:6%;transform:rotateX(90deg) translateZ(calc(var(--s)*.42));background:radial-gradient(circle,#f4ffd0 0%,var(--color-lime) 35%,transparent 72%);opacity:0;transition:opacity .6s .15s}
        .mbox-lid{position:absolute;inset:0;transform-style:preserve-3d;transform-origin:50% 0 calc(var(--s)/-2);transform:translateY(calc(var(--s)/-2)) rotateX(90deg) translateZ(0);transition:transform 1.1s cubic-bezier(.16,1,.3,1)}
        .mbox-lid-top{background:linear-gradient(140deg,#2c3238,#14171a);backface-visibility:visible}
        .mbox-lid-lip{position:absolute;inset:-3%;border:1px solid #59616a;transform:translateZ(-10px);background:#0d0f11}
        .mbox-jersey{position:absolute;left:14%;right:14%;top:8%;height:76%;transform:translateZ(0) translateY(6%) scale(.82);opacity:0;filter:brightness(0) drop-shadow(0 0 22px var(--color-lime));transition:transform 1.3s cubic-bezier(.16,1,.3,1) .25s,opacity .5s .3s}
        .mbox-glow{position:absolute;left:50%;top:6%;width:calc(var(--s)*1.5);height:calc(var(--s)*1.5);transform:translateX(-50%) scale(.5);background:radial-gradient(closest-side,color-mix(in srgb,var(--color-lime) 55%,transparent),transparent);opacity:0;transition:opacity .9s .2s,transform 1.4s cubic-bezier(.16,1,.3,1) .2s;pointer-events:none}
        .mbox-shadow{position:absolute;bottom:4%;left:50%;width:calc(var(--s)*1.25);height:calc(var(--s)*.2);transform:translateX(-50%);background:radial-gradient(closest-side,rgba(0,0,0,.75),transparent)}
        .mbox.is-open .mbox-lid{transform:translateY(calc(var(--s)/-2)) rotateX(90deg) translateZ(0) rotateX(118deg)}
        .mbox.is-open .mbox-inner{opacity:1}
        .mbox.is-open .mbox-jersey{opacity:1;transform:translateZ(0) translateY(-78%) scale(1)}
        .mbox.is-open .mbox-glow{opacity:1;transform:translateX(-50%) scale(1)}
        @keyframes mboxFloat{0%,100%{translate:0 0}50%{translate:0 -10px}}
        @media (prefers-reduced-motion:reduce){.mbox-cube{animation:none}}
      `}</style>
    </div>
  );
}
