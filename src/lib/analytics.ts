/**
 * Google Analytics 4 (property "dreszakes.shop", stream for www.dreszakes.shop).
 * Loaded only on the official domain (see components/Analytics.tsx), with Consent Mode v2:
 * analytics cookies stay off until the visitor accepts; ads storage is never granted.
 * Events are no-ops when the tag is not on the page (preview, localhost, admin).
 */
import { isCanonicalHost } from "./paths";

export const GA_ID = "G-T2CE3YLV5X";
export const CONSENT_KEY = "dzk-analytics-consent";

type Gtag = (...args: unknown[]) => void;
declare global {
  interface Window { gtag?: Gtag; dataLayer?: unknown[] }
}

export type GaItem = { item_id: string; item_name: string; price?: number | null; quantity?: number; item_variant?: string | null };

const clean = (i: GaItem) => ({ ...i, price: i.price ?? undefined, item_variant: i.item_variant ?? undefined });

export function track(event: string, params: Record<string, unknown> = {}, tries = 0) {
  if (typeof window === "undefined") return;
  if (typeof window.gtag !== "function") {
    // Events can fire during hydration, before the consent/bootstrap script has run. Retry for ~5 s;
    // on hosts without analytics (preview, localhost) the tag never appears and the event is dropped.
    if (tries < 25 && isCanonicalHost(window.location.host)) setTimeout(() => track(event, params, tries + 1), 200);
    return;
  }
  if (Array.isArray(params.items)) params = { ...params, items: (params.items as GaItem[]).map(clean) };
  window.gtag("event", event, params);
}

/** Value in RSD for a list of items. */
export const valueOf = (items: GaItem[]) => items.reduce((n, i) => n + (i.price ?? 0) * (i.quantity ?? 1), 0);
