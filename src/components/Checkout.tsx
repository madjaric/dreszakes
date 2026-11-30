"use client";
import { track } from "@/lib/analytics";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { cartTotal, giftEarned, useCart, type CartItem, type LiveProduct } from "@/lib/cart";
import { rsd } from "@/lib/format";
import { buildOrderMessage, orderCode, whatsappUrl, type Customer } from "@/lib/whatsapp";
import { NeutralJersey, Thumb } from "./JerseyVisual";
import { NoticeLine, QtyControl } from "./CartDrawer";
import GiftSize from "./GiftSize";
import { useSite } from "./SiteProvider";

/**
 * Checkout is organised around two replaceable concepts so a card gateway can be added later
 * without touching the form: a delivery option and a payment method. Today there is one of each.
 */
const PAYMENT_METHODS = [
  { id: "whatsapp", label: "Potvrda putem WhatsApp-a", note: "Porudžbina se šalje kao WhatsApp poruka. Način plaćanja i detalje isporuke dogovaramo u razgovoru." },
] as const;

const FIELDS: { key: keyof Customer; label: string; type: string; required: boolean; auto: string; span?: boolean; mode?: "numeric" | "tel" | "email" }[] = [
  { key: "fullName", label: "Ime i prezime", type: "text", required: true, auto: "name", span: true },
  { key: "phone", label: "Telefon", type: "tel", required: true, auto: "tel", mode: "tel" },
  { key: "email", label: "Email (opciono)", type: "email", required: false, auto: "email", mode: "email" },
  { key: "address", label: "Ulica i broj", type: "text", required: true, auto: "street-address", span: true },
  { key: "city", label: "Grad", type: "text", required: true, auto: "address-level2" },
  { key: "zip", label: "Poštanski broj (opciono)", type: "text", required: false, auto: "postal-code", mode: "numeric" },
];
const EMPTY: Customer = { fullName: "", phone: "", email: "", address: "", city: "", zip: "", note: "" };
type Sent = { code: string; message: string; opened: boolean; items: CartItem[]; total: number; gift: string | null };

export default function Checkout() {
  const site = useSite();
  const { items, hydrated, remove, clear, reconcile, giftSize } = useCart();
  const [form, setForm] = useState<Customer>(EMPTY);
  const [errors, setErrors] = useState<Partial<Record<keyof Customer | "gift" | "items", string>>>({});
  const [checking, setChecking] = useState(false);
  const [checkFailed, setCheckFailed] = useState(false);
  const [sent, setSent] = useState<Sent | null>(null);
  const [done, setDone] = useState(false);
  const busy = useRef(false);

  useEffect(() => {
    try { const saved = sessionStorage.getItem("dzk-checkout"); if (saved) setForm({ ...EMPTY, ...JSON.parse(saved) }); } catch {}
  }, []);
  useEffect(() => { try { sessionStorage.setItem("dzk-checkout", JSON.stringify(form)); } catch {} }, [form]);

  // GA4: one begin_checkout per visit to this page, once the persisted cart is available.
  const begun = useRef(false);
  useEffect(() => {
    if (begun.current || !items.length) return;
    begun.current = true;
    track("begin_checkout", { currency: "RSD", value: cartTotal(items), items: items.map((i) => ({ item_id: i.slug, item_name: i.title, price: i.price, quantity: i.qty, item_variant: i.size })) });
  }, [items]);

  // Re-check prices and availability against the live catalog once the cart is loaded.
  const slugKey = items.map((i) => i.slug).sort().join(",");
  useEffect(() => {
    if (!hydrated || !slugKey) return;
    const ctrl = new AbortController();
    setChecking(true);
    fetch(`/api/cards?slugs=${encodeURIComponent(slugKey)}`, { signal: ctrl.signal })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((live: LiveProduct[]) => { reconcile(live); setCheckFailed(false); })
      .catch((e) => { if (e.name !== "AbortError") setCheckFailed(true); })
      .finally(() => setChecking(false));
    return () => ctrl.abort();
  }, [hydrated, slugKey, reconcile]);

  const total = cartTotal(items);
  const gift = giftEarned(items, site.freeMysteryAt);
  const blocked = items.filter((i) => i.notice && i.notice.kind !== "price");

  const validate = () => {
    const e: typeof errors = {};
    for (const f of FIELDS) if (f.required && !form[f.key].trim()) e[f.key] = "Obavezno polje";
    if (form.phone.trim() && form.phone.replace(/\D/g, "").length < 8) e.phone = "Unesi ispravan broj telefona (najmanje 8 cifara)";
    if (form.email.trim() && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(form.email.trim())) e.email = "Unesi ispravnu email adresu";
    if (gift && !giftSize) e.gift = "Izaberi veličinu za gratis Mystery Dres";
    if (blocked.length) e.items = "Neki dresovi trenutno nisu dostupni. Ukloni ih da nastaviš.";
    setErrors(e);
    const first = (["items", "gift", ...FIELDS.map((f) => f.key)] as const).find((k) => e[k]);
    if (first) document.getElementById(first === "items" ? "co-items" : first === "gift" ? "co-gift" : `co-${first}`)?.focus();
    return !first;
  };

  const submit = (ev: React.FormEvent) => {
    ev.preventDefault();
    if (busy.current || !items.length || !validate()) return;
    busy.current = true;
    const code = orderCode();
    const g = gift && giftSize ? { size: giftSize } : null;
    const message = buildOrderMessage(items, form, { deliveryText: site.deliveryText, gift: g, code });
    // Opened from the click itself so browsers allow it. A null handle means it was blocked.
    track("whatsapp_order", { currency: "RSD", value: total, items: items.map((i) => ({ item_id: i.slug, item_name: i.title, price: i.price, quantity: i.qty, item_variant: i.size })) });
    const w = window.open(whatsappUrl(site.whatsappNumber, message), "_blank");
    if (w) w.opener = null;
    setSent({ code, message, opened: !!w, items, total, gift: g?.size ?? null });
    window.scrollTo({ top: 0 });
    setTimeout(() => { busy.current = false; }, 1500);
  };

  if (done) {
    return (
      <div className="shell flex min-h-[70svh] max-w-2xl flex-col justify-center pb-24 pt-[calc(var(--header-h)+32px)]">
        <p className="eyebrow eyebrow-lime">Hvala</p>
        <h1 className="display display-lg mt-3">Porudžbina je poslata</h1>
        <p className="mt-4 max-w-[52ch] text-silver">Javljamo ti se na WhatsApp-u sa potvrdom i rokom isporuke. Korpa je ispražnjena.</p>
        <Link href="/prodavnica" className="btn btn-lime mt-8 self-start">Nastavi kupovinu</Link>
      </div>
    );
  }

  if (sent) {
    const href = whatsappUrl(site.whatsappNumber, sent.message);
    return (
      <div className="shell max-w-3xl pb-24 pt-[calc(var(--header-h)+32px)]">
        <p className="eyebrow eyebrow-lime">Porudžbina {sent.code}</p>
        <h1 className="display display-lg mt-3">{sent.opened ? "Pošalji poruku u WhatsApp-u" : "Otvori WhatsApp"}</h1>
        <p className="mt-4 max-w-[56ch] text-[1.0625rem] text-silver">
          {sent.opened
            ? "Poruka sa porudžbinom je spremna u WhatsApp-u. Porudžbina važi kada je pošalješ i kada je potvrdimo u razgovoru."
            : "WhatsApp se nije otvorio automatski (verovatno ga je zaustavio pregledač). Otvori ga dugmetom ispod — poruka je već pripremljena."}
        </p>
        <div className="mt-6 flex flex-col gap-3 sm:flex-row">
          <a href={href} target="_blank" rel="noopener noreferrer" className={`btn ${sent.opened ? "btn-ghost" : "btn-lime"}`}>{sent.opened ? "Otvori WhatsApp ponovo" : "Otvori WhatsApp"}</a>
          <button type="button" onClick={() => { clear(); setDone(true); try { sessionStorage.removeItem("dzk-checkout"); } catch {} }} className={`btn ${sent.opened ? "btn-lime" : "btn-ghost"}`}>Poslao/la sam poruku</button>
          <button type="button" onClick={() => setSent(null)} className="btn btn-dark">Nazad na korpu</button>
        </div>
        <p className="mt-3 text-sm text-steel">Korpa ostaje sačuvana dok ne potvrdiš da si poslao/la poruku.</p>
        <OrderSummary items={sent.items} total={sent.total} gift={sent.gift} />
        <details className="mt-4 border border-line bg-coal">
          <summary className="cursor-pointer px-5 py-4 text-sm font-semibold">Tekst poruke</summary>
          <pre className="whitespace-pre-wrap break-words px-5 pb-5 font-sans text-sm text-silver">{sent.message}</pre>
        </details>
      </div>
    );
  }

  if (!hydrated) {
    return <div className="shell min-h-[70svh] pt-[calc(var(--header-h)+40px)]"><div className="skeleton h-12 w-64" /><div className="skeleton mt-6 h-72 w-full" /></div>;
  }

  if (items.length === 0) {
    return (
      <div className="shell flex min-h-[70svh] flex-col items-center justify-center pt-[var(--header-h)] text-center">
        <NeutralJersey className="w-24 opacity-50" />
        <h1 className="display display-md mt-6">Korpa je prazna</h1>
        <p className="mt-2 text-silver">Dodaj dres iz kolekcije pa se vrati ovde.</p>
        <Link href="/prodavnica" className="btn btn-lime mt-6">Pogledaj kolekciju</Link>
      </div>
    );
  }

  return (
    <div className="shell pb-28 pt-[calc(var(--header-h)+28px)]">
      <nav aria-label="Koraci" className="text-xs font-semibold uppercase tracking-[0.14em] text-steel">Korpa → <span className="text-chalk">Podaci za dostavu</span> → WhatsApp</nav>
      <h1 className="display display-lg mt-3">Naručivanje</h1>

      <form onSubmit={submit} noValidate className="mt-8 grid gap-10 lg:grid-cols-[1.35fr_1fr] lg:gap-16">
        <div className="order-2 space-y-10 lg:order-1">
          <fieldset>
            <legend className="display display-sm mb-5">Podaci za dostavu</legend>
            <div className="grid gap-4 sm:grid-cols-2">
              {FIELDS.map((f) => (
                <div key={f.key} className={f.span ? "sm:col-span-2" : ""}>
                  <label htmlFor={`co-${f.key}`} className="field-label">{f.label}</label>
                  <input
                    id={`co-${f.key}`} type={f.type} inputMode={f.mode} autoComplete={f.auto} required={f.required}
                    value={form[f.key]} onChange={(e) => { setForm((s) => ({ ...s, [f.key]: e.target.value })); if (errors[f.key]) setErrors((s) => ({ ...s, [f.key]: undefined })); }}
                    aria-invalid={!!errors[f.key]} aria-describedby={errors[f.key] ? `co-${f.key}-err` : undefined}
                    className="field"
                  />
                  {errors[f.key] && <p id={`co-${f.key}-err`} className="mt-1.5 text-sm text-signal">{errors[f.key]}</p>}
                </div>
              ))}
              <div className="sm:col-span-2">
                <label htmlFor="co-note" className="field-label">Napomena (opciono)</label>
                <textarea id="co-note" rows={3} value={form.note} onChange={(e) => setForm((s) => ({ ...s, note: e.target.value.slice(0, 300) }))} className="field resize-none" />
              </div>
            </div>
          </fieldset>

          <fieldset>
            <legend className="display display-sm mb-4">Dostava i potvrda</legend>
            <div className="divide-y divide-line border border-line bg-coal">
              <div className="flex items-center justify-between gap-4 p-4">
                <div><p className="font-semibold">Dostava širom Srbije</p><p className="mt-0.5 text-sm text-steel">{site.deliveryText}</p></div>
                <span className="shrink-0 text-sm font-semibold">{site.freeShipping ? "Besplatno" : "Po dogovoru"}</span>
              </div>
              {PAYMENT_METHODS.map((m) => (
                <div key={m.id} className="p-4"><p className="font-semibold">{m.label}</p><p className="mt-0.5 text-sm text-steel">{m.note}</p></div>
              ))}
            </div>
          </fieldset>
        </div>

        <aside className="order-1 lg:sticky lg:top-[calc(var(--header-h)+24px)] lg:order-2 lg:self-start" aria-label="Pregled porudžbine">
          <div className="border border-line bg-coal p-4 sm:p-5">
            <div className="flex items-baseline justify-between">
              <h2 className="display display-sm">Tvoja porudžbina</h2>
              {checking && <span className="text-xs text-steel" role="status">Proveravamo cene…</span>}
            </div>
            {checkFailed && <p className="mt-2 text-sm text-steel" role="status">Cene nismo mogli da proverimo (nema veze). Konačnu cenu potvrđujemo na WhatsApp-u.</p>}
            <ul id="co-items" tabIndex={-1} className="mt-2 divide-y divide-line outline-none">
              {items.map((i) => (
                <li key={i.key} className="flex gap-3.5 py-3.5">
                  <span className="relative h-[84px] w-[68px] shrink-0 overflow-hidden"><Thumb src={i.image} sizes="68px" jersey="w-10" /></span>
                  <div className="min-w-0 flex-1">
                    <div className="flex justify-between gap-3"><span className="font-semibold">{i.teamName ?? i.title}</span><span className="shrink-0 text-sm font-semibold tabular-nums">{rsd(i.price * i.qty)}</span></div>
                    <p className="mt-0.5 text-[0.8125rem] text-silver">{[i.kitLabel, i.versionLabel].filter(Boolean).join(" · ")}</p>
                    <p className="text-[0.8125rem] font-semibold">Veličina {i.size}</p>
                    {i.personalization && <p className="text-[0.8125rem] text-lime">Štampa: {[i.personalization.name, i.personalization.number].filter(Boolean).join(" ")}</p>}
                    <NoticeLine i={i} />
                    <div className="mt-2 flex items-center gap-3">
                      <QtyControl i={i} compact />
                      <button type="button" onClick={() => remove(i.key)} className="h-10 px-2 text-[0.75rem] font-semibold uppercase tracking-[0.14em] text-steel hover:text-chalk" aria-label={`Ukloni ${i.teamName ?? i.title}, veličina ${i.size}`}>Ukloni</button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
            {errors.items && <p className="mt-1 text-sm text-signal" role="alert">{errors.items}</p>}
            {gift && (
              <div id="co-gift" tabIndex={-1} className="mt-2 outline-none">
                <GiftSize id="co-gift-label" invalid={!!errors.gift} />
                {errors.gift && <p className="mt-1.5 text-sm text-signal" role="alert">{errors.gift}</p>}
              </div>
            )}
            <dl className="mt-3 space-y-1.5 border-t border-line pt-3 text-[0.9375rem]">
              <div className="flex justify-between"><dt className="text-silver">Međuzbir</dt><dd className="tabular-nums">{rsd(total)}</dd></div>
              <div className="flex justify-between"><dt className="text-silver">Dostava</dt><dd>{site.freeShipping ? "Besplatno" : "Po dogovoru"}</dd></div>
              <div className="flex items-baseline justify-between border-t border-line pt-2.5"><dt className="font-semibold">Ukupno</dt><dd className="display text-[2rem] tabular-nums">{rsd(total)}</dd></div>
            </dl>
            <button type="submit" disabled={blocked.length > 0} className="btn btn-lime btn-block mt-4 hidden lg:flex">Pošalji porudžbinu na WhatsApp</button>
            <p className="mt-3 hidden text-center text-xs text-steel lg:block">Otvara se WhatsApp sa pripremljenom porukom. Ništa se ne naplaćuje na sajtu.</p>
          </div>
        </aside>

        {/* Phones: the submit button stays reachable under the thumb. */}
        <div className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-ink/95 px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 backdrop-blur-md lg:hidden">
          <button type="submit" disabled={blocked.length > 0} className="btn btn-lime btn-block">Pošalji porudžbinu · {rsd(total)}</button>
        </div>
      </form>
    </div>
  );
}

function OrderSummary({ items, total, gift }: { items: CartItem[]; total: number; gift: string | null }) {
  return (
    <div className="mt-8 border border-line bg-coal p-5">
      <h2 className="text-sm font-semibold text-silver">Pregled porudžbine</h2>
      <ul className="mt-2 divide-y divide-line">
        {items.map((i) => (
          <li key={i.key} className="flex justify-between gap-4 py-3 text-[0.9375rem]">
            <span>{i.teamName ?? i.title} <span className="text-steel">· {[i.kitLabel, i.versionLabel, `vel. ${i.size}`, `×${i.qty}`].filter(Boolean).join(" · ")}</span></span>
            <span className="shrink-0 tabular-nums">{rsd(i.price * i.qty)}</span>
          </li>
        ))}
        {gift && <li className="flex justify-between gap-4 py-3 text-[0.9375rem]"><span>Mystery Dres <span className="text-steel">· gratis · vel. {gift}</span></span><span className="shrink-0 text-lime">0 RSD</span></li>}
      </ul>
      <div className="mt-3 flex justify-between border-t border-line pt-3"><span className="font-semibold">Ukupno</span><span className="display text-3xl tabular-nums">{rsd(total)}</span></div>
    </div>
  );
}
