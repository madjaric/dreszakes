import type { Metadata, Viewport } from "next";
import { Big_Shoulders, Instrument_Sans, Instrument_Serif } from "next/font/google";
import "./globals.css";
import { SITE_NAME, SITE_URL } from "@/lib/paths";

const display = Big_Shoulders({ subsets: ["latin", "latin-ext"], weight: "800", variable: "--font-display-src", display: "swap" });
const sans = Instrument_Sans({ subsets: ["latin", "latin-ext"], variable: "--font-sans-src", display: "swap" });
const serif = Instrument_Serif({ subsets: ["latin", "latin-ext"], weight: "400", style: "italic", variable: "--font-serif-src", display: "swap", preload: false });

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "Fudbalski dresovi klubova i reprezentacija | Dres za Keš",
    template: "%s | Dres za Keš",
  },
  description:
    "Fudbalski dresovi reprezentacija za Svetsko prvenstvo 2026 i klupske kolekcije sezone 2026/27. Fan i Player verzija, Mystery Dres. Dostava širom Srbije 10-14 radnih dana.",
  applicationName: SITE_NAME,
  authors: [{ name: SITE_NAME }],
  openGraph: { siteName: SITE_NAME, locale: "sr_RS", type: "website", images: ["/images/logo.png"] },
  twitter: { card: "summary_large_image" },
  icons: {
    icon: [{ url: "/favicon.ico" }, { url: "/favicon-32.png", sizes: "32x32", type: "image/png" }],
    apple: "/apple-touch-icon.png",
  },
  // Preview deployments set NOINDEX=1 so they never compete with the live domain.
  robots: process.env.NOINDEX === "1" ? { index: false, follow: false } : { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1, "max-video-preview": -1 },
};

export const viewport: Viewport = { themeColor: "#070809", width: "device-width", initialScale: 1 };

const ORG_LD = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": `${SITE_URL}/#organization`,
      name: SITE_NAME,
      url: `${SITE_URL}/`,
      logo: `${SITE_URL}/images/logo.png`,
      description: "Online prodavnica fudbalskih dresova reprezentacija i klubova u Srbiji.",
      areaServed: { "@type": "Country", name: "Srbija" },
      sameAs: ["https://www.instagram.com/dreszakes/"],
    },
    {
      "@type": "WebSite",
      "@id": `${SITE_URL}/#website`,
      url: `${SITE_URL}/`,
      name: SITE_NAME,
      inLanguage: "sr-RS",
      publisher: { "@id": `${SITE_URL}/#organization` },
    },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="sr-Latn" suppressHydrationWarning className={`${display.variable} ${sans.variable} ${serif.variable}`}>
      <head>
        {/* The previous site used hash routes (/#/world-cup/<slug>); old shared links land on the same clean URL. */}
        <script dangerouslySetInnerHTML={{ __html: "document.documentElement.classList.add('js');(function(h){if(h.indexOf('#/')===0){var p=h.slice(1).replace(/\\/+$/,'')||'/';location.replace(p)}})(location.hash)" }} />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ORG_LD) }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
