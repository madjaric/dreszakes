import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Stranica nije pronađena", robots: { index: false, follow: true } };

export default function NotFound() {
  return (
    <div className="shell flex min-h-[80svh] flex-col items-start justify-center pt-[var(--header-h)]">
      <p className="eyebrow eyebrow-lime">Greška 404</p>
      <h1 className="display display-xl mt-3">Van igre.</h1>
      <p className="mt-5 max-w-[44ch] text-silver">Stranica koju tražiš ne postoji ili je premeštena.</p>
      <div className="mt-8 flex flex-wrap gap-3">
        <Link href="/prodavnica" className="btn btn-lime">Svi dresovi</Link>
        <Link href="/" className="btn btn-ghost">Početna</Link>
      </div>
    </div>
  );
}
