"use client";
import { createContext, useContext, useEffect } from "react";
import { useCart } from "@/lib/cart";

export type PublicSettings = {
  whatsappNumber: string;
  deliveryText: string;
  freeShipping: boolean;
  freeMysteryAt: number;
  instagramUrl: string;
  instagramHandle: string;
  /** Sizes offered for the Mystery Dres (also used for the free gift). */
  mysterySizes: string[];
};

const Ctx = createContext<PublicSettings | null>(null);

export function SiteProvider({ settings, children }: { settings: PublicSettings; children: React.ReactNode }) {
  useEffect(() => {
    void useCart.persist.rehydrate();
  }, []);
  return <Ctx.Provider value={settings}>{children}</Ctx.Provider>;
}

export function useSite() {
  const v = useContext(Ctx);
  if (!v) throw new Error("useSite outside SiteProvider");
  return v;
}
