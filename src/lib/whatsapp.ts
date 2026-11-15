import type { CartItem } from "./cart";

export type Customer = { fullName: string; phone: string; email: string; address: string; city: string; zip: string; note: string };

export function whatsappUrl(number: string, text?: string) {
  const base = `https://wa.me/${number}`;
  return text ? `${base}?text=${encodeURIComponent(text)}` : base;
}

/** Order message for the whole cart + delivery details. Ordering is confirmed over WhatsApp. */
export function buildOrderMessage(items: CartItem[], customer: Customer, opts: { deliveryText: string; freeMystery: boolean }) {
  const total = items.reduce((s, i) => s + i.price * i.qty, 0);
  const lines = ["Zdravo! Želim da poručim:", ""];
  items.forEach((i, idx) => {
    const bits = [`${idx + 1}. ${i.teamName ?? i.title}`];
    if (i.kitLabel) bits.push(`${i.kitLabel} dres`);
    if (i.versionLabel) bits.push(i.versionLabel);
    bits.push(`vel. ${i.size}`, `x${i.qty}`, `${(i.price * i.qty).toLocaleString("sr-RS")} RSD`);
    let line = bits.join(" · ");
    if (i.personalization) line += ` (${i.personalization.name || "-"} ${i.personalization.number || ""})`.replace(/\s+\)/, ")");
    lines.push(line);
  });
  if (opts.freeMystery) lines.push("+ Mystery Dres GRATIS (akcija)");
  lines.push("", `Ukupno: ${total.toLocaleString("sr-RS")} RSD`, "", "Podaci za dostavu:");
  lines.push(`Ime i prezime: ${customer.fullName}`, `Telefon: ${customer.phone}`);
  if (customer.email) lines.push(`Email: ${customer.email}`);
  lines.push(`Adresa: ${customer.address}`, `Grad: ${customer.city}`);
  if (customer.zip) lines.push(`Poštanski broj: ${customer.zip}`);
  if (customer.note) lines.push(`Napomena: ${customer.note}`);
  lines.push("", `${opts.deliveryText}. Molim vas potvrdite porudžbinu. Hvala!`);
  return lines.join("\n");
}
