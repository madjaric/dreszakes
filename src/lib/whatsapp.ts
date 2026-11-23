import type { CartItem } from "./cart";

export type Customer = { fullName: string; phone: string; email: string; address: string; city: string; zip: string; note: string };

export function whatsappUrl(number: string, text?: string) {
  const base = `https://wa.me/${number}`;
  return text ? `${base}?text=${encodeURIComponent(text)}` : base;
}

const n = (v: number) => v.toLocaleString("sr-RS");

/** Short reference so the shop can match a WhatsApp message to the order and spot duplicates. */
export function orderCode(date = new Date()) {
  return "DZK-" + date.getTime().toString(36).slice(-6).toUpperCase();
}

/** Order message for the whole cart + delivery details. Ordering is confirmed over WhatsApp. */
export function buildOrderMessage(
  items: CartItem[],
  customer: Customer,
  opts: { deliveryText: string; gift: { size: string } | null; code: string },
) {
  const total = items.reduce((s, i) => s + i.price * i.qty, 0);
  const lines = [`Zdravo! Želim da poručim (porudžbina ${opts.code}):`, ""];
  items.forEach((i, idx) => {
    const what = [i.teamName ?? i.title, i.kitLabel && `${i.kitLabel} dres`, i.versionLabel].filter(Boolean).join(" · ");
    const price = i.qty > 1 ? `${i.qty} × ${n(i.price)} = ${n(i.price * i.qty)} RSD` : `${n(i.price)} RSD`;
    let line = `${idx + 1}. ${what} · vel. ${i.size} · ${price}`;
    if (i.personalization) line += ` · štampa: ${[i.personalization.name, i.personalization.number].filter(Boolean).join(" ")}`;
    lines.push(line);
  });
  if (opts.gift) lines.push(`+ Mystery Dres GRATIS (akcija) · vel. ${opts.gift.size}`);
  lines.push("", `Ukupno: ${n(total)} RSD`, "", "Podaci za dostavu:");
  lines.push(`Ime i prezime: ${customer.fullName}`, `Telefon: ${customer.phone}`);
  if (customer.email) lines.push(`Email: ${customer.email}`);
  lines.push(`Adresa: ${customer.address}`, `Grad: ${customer.city}`);
  if (customer.zip) lines.push(`Poštanski broj: ${customer.zip}`);
  if (customer.note) lines.push(`Napomena: ${customer.note}`);
  lines.push("", `${opts.deliveryText}. Molim vas potvrdite porudžbinu. Hvala!`);
  return lines.join("\n");
}
