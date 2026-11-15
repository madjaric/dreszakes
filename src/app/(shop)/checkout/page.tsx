import type { Metadata } from "next";
import Checkout from "@/components/Checkout";

export const metadata: Metadata = {
  title: "Naručivanje",
  description: "Završi porudžbinu fudbalskih dresova. Dostava širom Srbije 10-14 radnih dana.",
  alternates: { canonical: "/checkout" },
  robots: { index: false, follow: true },
};

export default function CheckoutPage() {
  return <Checkout />;
}
