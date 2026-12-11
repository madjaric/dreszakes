import { getCatalog } from "@/lib/catalog";
import Header, { type NavItem } from "@/components/Header";
import Footer from "@/components/Footer";
import CartDrawer from "@/components/CartDrawer";
import SearchOverlay from "@/components/SearchOverlay";
import { BottomNav, RevealInit, Toast } from "@/components/Chrome";
import QuickAddSheet from "@/components/QuickAddSheet";
import Analytics from "@/components/Analytics";
import { POPULAR_CLUBS } from "@/lib/club-seo";
import { Analytics as VercelAnalytics } from "@vercel/analytics/next";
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
  const popular = POPULAR_CLUBS.map((slug) => c.teams.find((t) => t.slug === slug)).filter((t) => t && c.products.some((p) => p.teamSlug === t.slug && p.status !== "draft")).map((t) => ({ name: t!.name, href: t!.path }));
  return (
    <SiteProvider settings={settings}>
      <a href="#sadrzaj" className="btn btn-lime sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100]">Preskoči na sadržaj</a>
      <Header nav={nav} />
      <main id="sadrzaj">{children}</main>
      <Footer leagues={c.leagues} settings={settings} popular={popular} />
      <Analytics />
      {/* Cookieless page-view counting (no consent needed); counts every visitor, unlike GA4. */}
      <VercelAnalytics />
      <BottomNav />
      <CartDrawer />
      <SearchOverlay />
      <QuickAddSheet />
      <Toast />
      <RevealInit />
    </SiteProvider>
  );
}
