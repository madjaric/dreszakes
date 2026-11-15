"use client";
import { create } from "zustand";
import { persist } from "zustand/middleware";

export type Personalization = { name: string; number: string };

export type CartItem = {
  key: string;
  slug: string;
  kind: "jersey" | "mystery";
  title: string;
  teamName: string | null;
  kitLabel: string | null;
  versionLabel: string | null;
  size: string;
  qty: number;
  price: number;
  image: string | null;
  path: string;
  personalization: Personalization | null;
};

type CartState = {
  items: CartItem[];
  open: boolean;
  /** Bumps on every add so the header badge can animate. */
  pulse: number;
  add: (item: Omit<CartItem, "key">) => void;
  setQty: (key: string, qty: number) => void;
  remove: (key: string) => void;
  clear: () => void;
  setOpen: (open: boolean) => void;
};

const keyOf = (i: Omit<CartItem, "key">) =>
  [i.slug, i.size, i.personalization?.name ?? "", i.personalization?.number ?? ""].join("|");

export const useCart = create<CartState>()(
  persist(
    (set) => ({
      items: [],
      open: false,
      pulse: 0,
      add: (item) =>
        set((s) => {
          const key = keyOf(item);
          const existing = s.items.find((i) => i.key === key);
          const items = existing
            ? s.items.map((i) => (i.key === key ? { ...i, qty: Math.min(20, i.qty + item.qty) } : i))
            : [...s.items, { ...item, key }];
          return { items, pulse: s.pulse + 1, open: true };
        }),
      setQty: (key, qty) =>
        set((s) => ({ items: s.items.map((i) => (i.key === key ? { ...i, qty: Math.max(1, Math.min(20, qty)) } : i)) })),
      remove: (key) => set((s) => ({ items: s.items.filter((i) => i.key !== key) })),
      clear: () => set({ items: [] }),
      setOpen: (open) => set({ open }),
    }),
    { name: "dzk-cart-v1", partialize: (s) => ({ items: s.items }), skipHydration: true },
  ),
);

export const cartCount = (items: CartItem[]) => items.reduce((n, i) => n + i.qty, 0);
export const cartTotal = (items: CartItem[]) => items.reduce((n, i) => n + i.qty * i.price, 0);
/** Jerseys that count toward the "buy N → free Mystery Dres" promo. */
export const promoQty = (items: CartItem[]) => items.filter((i) => i.kind === "jersey").reduce((n, i) => n + i.qty, 0);
