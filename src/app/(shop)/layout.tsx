import { getCatalog } from "@/lib/catalog";
import Header, { type NavItem } from "@/components/Header";
import Footer from "@/components/Footer";
import CartDrawer from "@/components/CartDrawer";
import SearchOverlay from "@/components/SearchOverlay";
import { BottomNav, RevealInit, Toast } from "@/components/Chrome";
import QuickAddSheet from "@/components/QuickAddSheet";
import Analytics from "@/components/Analytics";
import { SiteProvider, type PublicSettings } from "@/components/SiteProvider";

export default async function ShopLayout({ children }: { children: React.ReactNode }) {
  const c = await getCatalog();
  const s = c.settings;
  const settings: PublicSettings = {
    whatsappNumber: s.whatsappNumber,
    deliveryText: s.deliveryText,
    freeShipping: s.freeShipping,
    freeMysteryAt: s.freeMysteryAt,
    instagramUrl: s.instagramUrl,
    instagramHandle: s.instagramHandle,
    mysterySizes: c.products.find((p) => p.kind === "mystery" && p.status === "active")?.sizes ?? [],
  };
  const hasRetro = c.products.some((p) => p.retro && p.status !== "draft");
  const nav: NavItem[] = [
    { label: "Nova sezona", href: "/prodavnica" },
    { label: "Klubovi", href: "/klubovi" },
    { label: "Reprezentacije", href: "/world-cup" },
    ...(hasRetro ? [{ label: "Retro", href: "/retro" }] : []),
    { label: "Mystery", href: "/mystery-dres" },
  ];
  return (
    <SiteProvider settings={settings}>
      <a href="#sadrzaj" className="btn btn-lime sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100]">Preskoči na sadržaj</a>
      <Header nav={nav} />
      <main id="sadrzaj">{children}</main>
      <Footer leagues={c.leagues} settings={settings} />
      <Analytics />
      <BottomNav />
      <CartDrawer />
      <SearchOverlay />
      <QuickAddSheet />
      <Toast />
      <RevealInit />
    </SiteProvider>
  );
}
