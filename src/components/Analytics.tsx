"use client";
import Script from "next/script";
import Link from "next/link";
import { useEffect, useState } from "react";
import { CONSENT_KEY, GA_ID } from "@/lib/analytics";
import { isCanonicalHost } from "@/lib/paths";

/**
 * GA4 with Consent Mode v2. Nothing is loaded on preview or local hosts.
 * Until the visitor chooses, analytics storage is denied (no analytics cookies are set);
 * "Prihvatam" grants analytics storage only. Ads storage, user data and personalization stay denied.
 */
export default function Analytics() {
  const [enabled, setEnabled] = useState(false);
  const [ask, setAsk] = useState(false);

  useEffect(() => {
    if (!isCanonicalHost(window.location.host)) return;
    setEnabled(true);
    let choice: string | null = null;
    try { choice = localStorage.getItem(CONSENT_KEY); } catch {}
    if (!choice) setAsk(true);
  }, []);

  const decide = (granted: boolean) => {
    try { localStorage.setItem(CONSENT_KEY, granted ? "granted" : "denied"); } catch {}
    window.gtag?.("consent", "update", { analytics_storage: granted ? "granted" : "denied" });
    setAsk(false);
  };

  if (!enabled) return null;
  return (
    <>
      <Script id="ga-consent" strategy="afterInteractive">{`
        window.dataLayer = window.dataLayer || [];
        function gtag(){dataLayer.push(arguments);}
        window.gtag = gtag;
        var c = null; try { c = localStorage.getItem(${JSON.stringify(CONSENT_KEY)}); } catch (e) {}
        gtag('consent', 'default', {
          analytics_storage: c === 'granted' ? 'granted' : 'denied',
          ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied',
          wait_for_update: 500
        });
        gtag('js', new Date());
        gtag('config', ${JSON.stringify(GA_ID)});
      `}</Script>
      {/* The tag itself loads when the browser is idle, so it never competes with the page or the 3D rack. */}
      <Script src={`https://www.googletagmanager.com/gtag/js?id=${GA_ID}`} strategy="lazyOnload" />
      {ask && (
        <div role="region" aria-label="Kolačići" className="fixed inset-x-3 bottom-[calc(72px+env(safe-area-inset-bottom))] z-[60] mx-auto max-w-xl border border-line bg-coal/95 p-4 shadow-2xl backdrop-blur-md lg:bottom-5">
          <p className="text-sm text-silver">
            Koristimo analitičke kolačiće (Google Analytics) da vidimo kako se sajt koristi. Bez tvoje saglasnosti ne postavljamo ih.{" "}
            <Link href="/privatnost" className="text-chalk underline decoration-lime underline-offset-4">Više o privatnosti</Link>
          </p>
          <div className="mt-3 flex gap-2">
            <button type="button" onClick={() => decide(true)} className="btn btn-lime btn-sm">Prihvatam</button>
            <button type="button" onClick={() => decide(false)} className="btn btn-ghost btn-sm">Odbijam</button>
          </div>
        </div>
      )}
    </>
  );
}
