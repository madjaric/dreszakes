"use client";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { track } from "./analytics";

export type Personalization = { name: string; number: string };

/** Set by checkout when the item no longer matches the live catalog. */
export type CartNotice = { kind: "price"; previous: number } | { kind: "unavailable" } | { kind: "size" };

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
  notice?: CartNotice | null;
};

/** Live product data used to re-check a persisted cart (see /api/cards). */
export type LiveProduct = { slug: string; status: string; price: number | null; sizes: string[] };

type CartState = {
  items: CartItem[];
  /** Size chosen for the free Mystery Dres (promotion). */
  giftSize: string | null;
  open: boolean;
  hydrated: boolean;
  /** Bumps on every add so the header badge can animate. */
  pulse: number;
  add: (item: Omit<CartItem, "key">) => void;
  setQty: (key: string, qty: number) => void;
  remove: (key: string) => void;
  clear: () => void;
  setOpen: (open: boolean) => void;
  setGiftSize: (size: string | null) => void;
  /** Applies live prices/availability; returns true when anything changed. */
  reconcile: (live: LiveProduct[]) => boolean;
};

export const MAX_QTY = 20;

const keyOf = (i: Pick<CartItem, "slug" | "size" | "personalization">) =>
  [i.slug, i.size, i.personalization?.name ?? "", i.personalization?.number ?? ""].join("|");

export const useCart = create<CartState>()(
  persist(
    (set, get) => ({
      items: [],
      giftSize: null,
      open: false,
      hydrated: false,
      pulse: 0,
      add: (item) => {
        track("add_to_cart", { currency: "RSD", value: item.price * item.qty, items: [{ item_id: item.slug, item_name: item.title, price: item.price, quantity: item.qty, item_variant: item.size }] });
        set((s) => {
          const key = keyOf(item);
          const existing = s.items.find((i) => i.key === key);
          const items = existing
            ? s.items.map((i) => (i.key === key ? { ...i, qty: Math.min(MAX_QTY, i.qty + item.qty), price: item.price, notice: null } : i))
            : [...s.items, { ...item, key, notice: null }];
          return { items, pulse: s.pulse + 1, open: true };
        });
      },
      setQty: (key, qty) =>
        set((s) => ({ items: s.items.map((i) => (i.key === key ? { ...i, qty: Math.max(1, Math.min(MAX_QTY, qty)) } : i)) })),
      remove: (key) => {
        const it = get().items.find((i) => i.key === key);
        if (it) track("remove_from_cart", { currency: "RSD", value: it.price * it.qty, items: [{ item_id: it.slug, item_name: it.title, price: it.price, quantity: it.qty, item_variant: it.size }] });
        set((s) => ({ items: s.items.filter((i) => i.key !== key) }));
      },
      clear: () => set({ items: [], giftSize: null }),
      setOpen: (open) => set({ open }),
      setGiftSize: (giftSize) => set({ giftSize }),
      reconcile: (live) => {
        const bySlug = new Map(live.map((l) => [l.slug, l]));
        let changed = false;
        const items = get().items.map((i) => {
          const l = bySlug.get(i.slug);
          let notice: CartNotice | null = null;
          let price = i.price;
          if (!l || l.status !== "active" || l.price == null) notice = { kind: "unavailable" };
          else if (!l.sizes.includes(i.size)) notice = { kind: "size" };
          else if (l.price !== i.price) { notice = { kind: "price", previous: i.price }; price = l.price; }
          if (notice || i.notice) changed = changed || JSON.stringify(notice) !== JSON.stringify(i.notice ?? null) || price !== i.price;
          return { ...i, price, notice };
        });
        if (changed) set({ items });
        return changed;
      },
    }),
    {
      name: "dzk-cart-v1",
      version: 2,
      partialize: (s) => ({ items: s.items, giftSize: s.giftSize }),
      skipHydration: true,
      onRehydrateStorage: () => () => useCart.setState({ hydrated: true }),
    },
  ),
);

export const cartCount = (items: CartItem[]) => items.reduce((n, i) => n + i.qty, 0);
export const cartTotal = (items: CartItem[]) => items.reduce((n, i) => n + i.qty * i.price, 0);
/** Jerseys that count toward the "4 jerseys → one free Mystery Dres" promotion (Mystery itself does not count). */
export const promoQty = (items: CartItem[]) => items.filter((i) => i.kind === "jersey").reduce((n, i) => n + i.qty, 0);
export const giftEarned = (items: CartItem[], threshold: number) => threshold > 0 && promoQty(items) >= threshold;
