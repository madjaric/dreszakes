"use client";
import { create } from "zustand";
import type { ProductCardData } from "./types";

type UiState = {
  search: boolean;
  /** Product shown in the quick-add sheet. */
  quick: ProductCardData | null;
  setQuick: (p: ProductCardData | null) => void;
  setSearch: (v: boolean) => void;
  toast: { id: number; text: string } | null;
  notify: (text: string) => void;
};

export const useUi = create<UiState>((set) => ({
  search: false,
  quick: null,
  setQuick: (quick) => set({ quick }),
  setSearch: (search) => set({ search }),
  toast: null,
  notify: (text) => {
    const id = Date.now();
    set({ toast: { id, text } });
    setTimeout(() => set((s) => (s.toast?.id === id ? { toast: null } : s)), 2600);
  },
}));
