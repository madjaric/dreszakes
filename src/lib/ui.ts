"use client";
import { create } from "zustand";

type UiState = {
  search: boolean;
  setSearch: (v: boolean) => void;
  toast: { id: number; text: string } | null;
  notify: (text: string) => void;
};

export const useUi = create<UiState>((set) => ({
  search: false,
  setSearch: (search) => set({ search }),
  toast: null,
  notify: (text) => {
    const id = Date.now();
    set({ toast: { id, text } });
    setTimeout(() => set((s) => (s.toast?.id === id ? { toast: null } : s)), 2600);
  },
}));
