"use client";
import { useCart } from "@/lib/cart";
import SizePicker from "./SizePicker";
import { useSite } from "./SiteProvider";

/** Size for the free Mystery Dres. Shown in the cart and at checkout once the promotion applies. */
export default function GiftSize({ id, invalid }: { id: string; invalid?: boolean }) {
  const { mysterySizes } = useSite();
  const giftSize = useCart((s) => s.giftSize);
  const setGiftSize = useCart((s) => s.setGiftSize);
  if (!mysterySizes.length) return null;
  return (
    <div className={`border p-3.5 ${invalid ? "border-signal/70" : "border-lime/40"} bg-lime/[0.06]`}>
      <p id={id} className="text-sm font-semibold text-chalk">
        Gratis Mystery Dres{" "}
        <span className={invalid && !giftSize ? "text-signal" : "text-lime"}>{giftSize ? `· vel. ${giftSize}` : "· izaberi veličinu"}</span>
      </p>
      <div className="mt-2.5">
        <SizePicker sizes={mysterySizes} value={giftSize} onChange={setGiftSize} labelId={id} invalid={invalid && !giftSize} />
      </div>
    </div>
  );
}
