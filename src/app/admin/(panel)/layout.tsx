import Link from "next/link";
import type { Metadata } from "next";
import { requireAdmin } from "@/lib/admin-auth";
import { logout } from "../actions";

export const metadata: Metadata = { title: "Admin", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await requireAdmin();
  return (
    <div className="min-h-[100svh]">
      <header className="sticky top-0 z-20 border-b border-line bg-ink/95 backdrop-blur">
        <div className="shell flex h-14 items-center gap-6">
          <Link href="/admin" className="display text-xl">DRES<span className="text-lime">ZA</span>KEŠ <span className="eyebrow ml-2 align-middle">Admin</span></Link>
          <nav className="ml-auto flex items-center gap-5 text-[0.6875rem] font-semibold uppercase tracking-[0.18em] text-silver">
            <Link href="/admin" className="hover:text-chalk">Kolekcije</Link>
            <Link href="/admin/podesavanja" className="hover:text-chalk">Podešavanja</Link>
            <Link href="/" className="hover:text-chalk" target="_blank">Sajt ↗</Link>
            <form action={logout}><button className="uppercase tracking-[0.18em] hover:text-chalk">Odjava</button></form>
          </nav>
        </div>
      </header>
      <main className="shell py-10">{children}</main>
    </div>
  );
}
