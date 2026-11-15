"use client";
import { create } from "zustand";

export type HangerItem = {
  slug: string;
  name: string;
  sub: string;
  price: number | null;
  path: string;
  /** Prepared cut-out (public/hero/*.webp) and its width/height ratio. */
  image: string | null;
  aspect: number;
  buyable: boolean;
  /** What the link opens: one product, a club collection, or the shop. */
  kind: "product" | "team" | "shop";
};

/** Render-worthy state (drives DOM). */
export const useHanger = create<{
  /** Jersey under the pointer (desktop). */
  active: number | null;
  /** Jersey currently facing the camera. */
  front: number;
  ready: boolean;
  intro: boolean;
  setActive: (i: number | null) => void;
  setFront: (i: number) => void;
  setReady: (v: boolean) => void;
  setIntro: (v: boolean) => void;
}>((set) => ({
  active: null,
  front: 0,
  ready: false,
  intro: false,
  setActive: (active) => set((s) => (s.active === active ? s : { active })),
  setFront: (front) => set((s) => (s.front === front ? s : { front })),
  setReady: (ready) => set({ ready }),
  setIntro: (intro) => set({ intro }),
}));

/** Per-frame values. Plain object so nothing re-renders at 60fps. */
export const rig = {
  pointerX: 0,
  pointerY: 0,
  /** Carousel rotation (radians) and where it is heading. */
  rot: 0,
  targetRot: 0,
  rotVel: 0,
  rotAcc: 0,
  dragging: false,
  /** Radians of carousel rotation per pixel of horizontal drag. */
  radPerPx: 0.002,
  /** Idle rotation is held off until this timestamp (ms) after any interaction. */
  idleAfter: 0,
  introT: 0,
  introSkip: false,
  count: 0,
  mobile: false,
};

export const INTRO_LENGTH = 2.8;
export const step = () => (Math.PI * 2) / Math.max(1, rig.count);
export const touch = (ms = 6000) => { rig.idleAfter = performance.now() + ms; };

/** Index of the jersey facing the camera for a given rotation. */
export function frontIndex(rot = rig.rot) {
  const n = rig.count;
  return ((Math.round(-rot / step()) % n) + n) % n;
}

/** Rotate the rack the short way round so jersey `i` faces the camera. */
export function centerOn(i: number) {
  const want = -i * step();
  const turn = Math.PI * 2;
  rig.targetRot = want + Math.round((rig.targetRot - want) / turn) * turn;
  touch();
}
