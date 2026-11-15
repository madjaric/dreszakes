"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { cartTotal, promoQty, useCart, type CartItem } from "@/lib/cart";
import { rsd } from "@/lib/format";
import { buildOrderMessage, whatsappUrl, type Customer } from "@/lib/whatsapp";
import { NeutralJersey, Thumb } from "./JerseyVisual";
import { useSite } from "./SiteProvider";

/**
 * Checkout is organised around two replaceable concepts so a card gateway can be added later
 * without touching the form: a delivery option and a payment method. Today there is one of each.
 */
type PaymentMethod = { id: string; label: string; note: string; submit: (ctx: { items: CartItem[]; customer: Customer; message: string; number: string }) => void };
const PAYMENT_METHODS: PaymentMethod[] = [
  {
    id: "whatsapp",
    label: "Potvrda putem WhatsApp-a",
    note: "Porudžbina se šalje kao poruka. Način plaćanja i detalje isporuke dogovaramo u razgovoru.",
    submit: ({ message, number }) => { window.open(whatsappUrl(number, message), "_blank", "noopener,noreferrer"); },
  },
];

const FIELDS: { key: keyof Customer; label: string; type: string; required: boolean; auto: string; span?: boolean; mode?: "numeric" | "tel" | "email" }[] = [
  { key: "fullName", label: "Ime i prezime", type: "text", required: true, auto: "name", span: true },
  { key: "phone", label: "Telefon", type: "tel", required: true, auto: "tel", mode: "tel" },
  { key: "email", label: "Email (opciono)", type: "email", required: false, auto: "email", mode: "email" },
  { key: "address", label: "Adresa", type: "text", required: true, auto: "street-address", span: true },
  { key: "city", label: "Grad", type: "text", required: true, auto: "address-level2" },
  { key: "zip", label: "Poštanski broj (opciono)", type: "text", required: false, auto: "postal-code", mode: "numeric" },
];
const EMPTY: Customer = { fullName: "", phone: "", email: "", address: "", city: "", zip: "", note: "" };

export default function Checkout() {
  const site = useSite();
  const { items, clear, remove, setQty } = useCart();
  const [hydrated, setHydrated] = useState(false);
  const [form, setForm] = useState<Customer>(EMPTY);
  const [errors, setErrors] = useState<Partial<Record<keyof Customer, string>>>({});
  const [method, setMethod] = useState(PAYMENT_METHODS[0].id);
  const [sent, setSent] = useState<{ items: CartItem[]; total: number; message: string } | null>(null);

  useEffect(() => {
    setHydrated(true);
    try { const saved = sessionStorage.getItem("dzk-checkout"); if (saved) setForm({ ...EMPTY, ...JSON.parse(saved) }); } catch {}
  }, []);
  useEffect(() => { try { sessionStorage.setItem("dzk-checkout", JSON.stringify(form)); } catch {} }, [form]);

  const total = cartTotal(items);
  const freeMystery = site.freeMysteryAt > 0 && promoQty(items) >= site.freeMysteryAt;

  const validate = () => {
    const e: Partial<Record<keyof Customer, string>> = {};
    for (const f of FIELDS) if (f.required && !form[f.key].trim()) e[f.key] = "Obavezno polje";
    if (form.phone.trim() && form.phone.replace(/\D/g, "").length < 8) e.phone = "Unesi ispravan broj telefona";
    if (form.email.trim() && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(form.email)) e.email = "Unesi ispravnu email adresu";
    setErrors(e);
    const first = Object.keys(e)[0];
    if (first) document.getElementById(`co-${first}`)?.focus();
    return !first;
  };

  const submit = (ev: React.FormEvent) => {
    ev.preventDefault();
    if (!items.length || !validate()) return;
    const message = buildOrderMessage(items, form, { deliveryText: site.deliveryText, freeMystery });
    PAYMENT_METHODS.find((m) => m.id === method)!.submit({ items, customer: form, message, number: site.whatsappNumber });
    setSent({ items, total, message });
    clear();
    window.scrollTo({ top: 0 });
  };

  if (sent) {
    return (
      <div className="shell max-w-3xl pb-24 pt-[calc(var(--header-h)+40px)]">
        <p className="eyebrow eyebrow-lime">Porudžbina pripremljena</p>
        <h1 className="display display-lg mt-3">Još jedan korak</h1>
        <p className="mt-5 max-w-[56ch] text-[1.0625rem] text-silver">
          Otvorili smo WhatsApp sa tvojom porudžbinom. <strong className="text-chalk">Pošalji poruku</strong> da bismo je primili — porudžbina je važeća tek kada je potvrdimo u razgovoru.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <a href={whatsappUrl(site.whatsappNumber, sent.message)} target="_blank" rel="noopener noreferrer" className="btn btn-lime">Otvori WhatsApp ponovo</a>
          <Link href="/prodavnica" className="btn btn-ghost">Nastavi kupovinu</Link>
        </div>
        <div className="mt-10 border border-line bg-coal p-6">
          <h2 className="eyebrow mb-4">Pregled</h2>
          <ul className="divide-y divide-line">
            {sent.items.map((i) => (
              <li key={i.key} className="flex justify-between gap-4 py-3 text-[0.9375rem]">
                <span>{i.teamName ?? i.title} <span className="text-steel">· {[i.kitLabel, i.versionLabel, `vel. ${i.size}`, `×${i.qty}`].filter(Boolean).join(" · ")}</span></span>
                <span className="shrink-0 tabular-nums">{rsd(i.price * i.qty)}</span>
              </li>
            ))}
          </ul>
          <div className="mt-4 flex justify-between border-t border-line pt-4"><span className="eyebrow pt-1">Ukupno</span><span className="display text-3xl tabular-nums">{rsd(sent.total)}</span></div>
          <p className="mt-3 text-sm text-steel">{site.deliveryText}{site.freeShipping ? " · besplatna dostava" : ""}</p>
        </div>
      </div>
    );
  }

  if (hydrated && items.length === 0) {
    return (
      <div className="shell flex min-h-[70svh] flex-col items-center justify-center pt-[var(--header-h)] text-center">
        <NeutralJersey className="w-28 opacity-50" />
        <h1 className="display display-md mt-6">Korpa je prazna</h1>
        <Link href="/prodavnica" className="btn btn-lime mt-6">Pogledaj kolekciju</Link>
      </div>
    );
  }

  return (
    <div className="shell pb-24 pt-[calc(var(--header-h)+32px)]">
      <p className="eyebrow">Korpa → Naručivanje</p>
      <h1 className="display display-lg mt-3">Naručivanje</h1>

      <form onSubmit={submit} noValidate className="mt-10 grid gap-10 lg:grid-cols-[1.35fr_1fr] lg:gap-16">
        <div className="space-y-12">
          <fieldset>
            <legend className="display display-sm mb-5 flex items-baseline gap-3"><span className="text-base text-lime">01</span> Podaci za dostavu</legend>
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
            <legend className="display display-sm mb-5 flex items-baseline gap-3"><span className="text-base text-lime">02</span> Dostava</legend>
            <div className="flex items-center justify-between gap-4 border border-lime bg-coal p-4">
              <div><p className="font-semibold">Dostava širom Srbije</p><p className="mt-0.5 text-sm text-steel">{site.deliveryText}</p></div>
              <span className="shrink-0 text-sm font-semibold">{site.freeShipping ? "Besplatno" : "Po dogovoru"}</span>
            </div>
          </fieldset>

          <fieldset>
            <legend className="display display-sm mb-5 flex items-baseline gap-3"><span className="text-base text-lime">03</span> Potvrda i plaćanje</legend>
            <div className="space-y-2">
              {PAYMENT_METHODS.map((m) => (
                <label key={m.id} className={`flex cursor-pointer gap-4 border bg-coal p-4 transition-colors ${method === m.id ? "border-lime" : "border-line hover:border-silver"}`}>
                  <input type="radio" name="method" value={m.id} checked={method === m.id} onChange={() => setMethod(m.id)} className="mt-1 h-4 w-4 accent-[var(--color-lime)]" />
                  <span><span className="block font-semibold">{m.label}</span><span className="mt-0.5 block text-sm text-steel">{m.note}</span></span>
                </label>
              ))}
            </div>
          </fieldset>
        </div>

        <aside className="lg:sticky lg:top-[calc(var(--header-h)+24px)] lg:self-start" aria-label="Pregled porudžbine">
          <div className="border border-line bg-coal p-5 sm:p-6">
            <h2 className="display display-sm mb-2">Pregled porudžbine</h2>
            <ul className="divide-y divide-line">
              {items.map((i) => (
                <li key={i.key} className="flex gap-4 py-4">
                  <span className="relative h-[84px] w-[68px] shrink-0 overflow-hidden">
                    <Thumb src={i.image} sizes="68px" jersey="w-10" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex justify-between gap-3"><span className="font-semibold">{i.teamName ?? i.title}</span><span className="shrink-0 text-sm tabular-nums">{rsd(i.price * i.qty)}</span></div>
                    <p className="mt-0.5 text-[0.8125rem] text-steel">{[i.kitLabel, i.versionLabel, `Vel. ${i.size}`].filter(Boolean).join(" · ")}</p>
                    {i.personalization && <p className="text-[0.8125rem] text-lime">Štampa: {i.personalization.name} {i.personalization.number}</p>}
                    <div className="mt-2 flex items-center gap-4">
                      <div className="flex h-8 items-center border border-line">
                        <button type="button" onClick={() => setQty(i.key, i.qty - 1)} disabled={i.qty <= 1} className="h-full w-8 text-silver disabled:opacity-30" aria-label="Smanji količinu">−</button>
                        <span className="w-6 text-center text-sm tabular-nums">{i.qty}</span>
                        <button type="button" onClick={() => setQty(i.key, i.qty + 1)} className="h-full w-8 text-silver" aria-label="Povećaj količinu">+</button>
                      </div>
                      <button type="button" onClick={() => remove(i.key)} className="eyebrow link-underline hover:text-chalk">Ukloni</button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
            {freeMystery && <p className="border-t border-line py-3 text-sm font-semibold text-lime">+ Mystery Dres gratis uz ovu porudžbinu</p>}
            <dl className="space-y-2 border-t border-line pt-4 text-[0.9375rem]">
              <div className="flex justify-between"><dt className="text-silver">Međuzbir</dt><dd className="tabular-nums">{rsd(total)}</dd></div>
              <div className="flex justify-between"><dt className="text-silver">Dostava</dt><dd>{site.freeShipping ? "Besplatno" : "Po dogovoru"}</dd></div>
              <div className="flex items-baseline justify-between border-t border-line pt-3"><dt className="eyebrow">Ukupno</dt><dd className="display text-[2rem] tabular-nums">{rsd(total)}</dd></div>
            </dl>
            <button type="submit" className="btn btn-lime btn-block mt-5">Pošalji porudžbinu</button>
            <p className="mt-3 text-center text-xs text-steel">Otvara se WhatsApp sa pripremljenom porukom. Ništa se ne naplaćuje na sajtu.</p>
          </div>
        </aside>
      </form>
    </div>
  );
}
